---
title: "Design Notes - Distributed Rate Limiter"
description: "Building an exact Redis-backed rolling quota, then testing what atomicity, timeouts, eviction, and recovery actually guarantee."
---

> AI has been used to create this writeup. It is a curated interpretation of the Codex build transcript, my own development notes, and the documentation I created during the project.

I built this project to understand what a rate limiter can promise when several API instances share the same clients. A counter in Python memory would give each process its own quota. Moving the counter to Redis solves that coordination problem, but leaves harder questions: what happens between commands, when a response is lost, or when Redis forgets the counter?

My primary requirement became precise: **at most five accepted requests per client in any rolling 60-second interval**. Five was deliberately small enough to inspect every event. The point was to make the correctness boundary visible before thinking about higher throughput.

The result is a locally reproducible FastAPI service backed by Redis, with an exact sliding-window log as the primary limiter. I also implemented fixed-window and token-bucket endpoints to compare their guarantees, and kept an intentionally unsafe endpoint to reproduce a failure. There is no public API deployment; the implementation and this case study are the published artifacts.

## The system I ended up with

Docker Compose runs one FastAPI container and one Redis instance. An optional second API container uses the same Redis connection. Separate Compose profiles contain tests and isolated memory, persistence, and replication labs; those lab instances are outside the application's request path.

```mermaid Local architecture: both API instances enforce one Redis-backed quota.
flowchart TB
    C["Caller or local load generator"]
    subgraph API["Local Docker Compose: API processes"]
        A["FastAPI :8000"]
        B["Optional FastAPI :8001"]
        O["Per-process metrics and JSON logs"]
    end
    R[("Shared Redis: quota state and TIME")]
    C -->|"X-Client-ID"| A
    C -->|"X-Client-ID"| B
    A -->|"Atomic Lua decision"| R
    B -->|"Atomic Lua decision"| R
    R -->|"Decision, count, Redis time"| A
    R -->|"Decision, count, Redis time"| B
    A --> O
    B --> O
    A -->|"HTTP 200 / 429 / 503"| C
    B -->|"HTTP 200 / 429 / 503"| C
```

The API processes have separate Python memory and separate metrics. The quota lives in Redis. I verified this by alternating six requests for one fresh client between ports 8000 and 8001: the responses were `200, 200, 200, 200, 200, 429`, and Redis held five accepted events. That demonstrates shared enforcement across two local instances. I did not test a load balancer or a multi-region deployment.

Every experimental endpoint requires `X-Client-ID`; a missing header returns 400. I chose a caller-controlled header so I could simulate clients easily. It is not authentication: changing it evades the quota. The limits are constants, not per-client configuration.

### The API surface

| GET route | Purpose | Decision behavior |
| --- | --- | --- |
| `/counter` | Shared-state connectivity experiment | Increments forever; no limit or TTL |
| `/demo` | Intentionally unsafe fixed window | Five allowed; later attempts receive 429; injected failure can return 500 |
| `/demo-atomic` | Lua fixed window | Five allowed per anchored 60-second window; later attempts receive 429 |
| `/demo-sliding` | Primary exact rolling quota | Allows only when fewer than five accepted events remain in the preceding 60 seconds |
| `/demo-token` | Burst-friendly comparison | Five-token capacity; one token refills every 12 seconds |
| `/metrics` | Prometheus text | Process-local counters and histograms; no client header required |

Redis errors return 503. For the limiter failure path, I chose fail-closed behavior with `Retry-After: 1`: if the service cannot establish a trustworthy decision, it does not report the request as allowed. A 429 means the quota was checked and exhausted; a 503 means the check could not safely complete.

## Choosing the policy before the algorithm

My first limiter used a fixed window beginning with a client's first request. It needed only one integer counter, but allowed a boundary burst: five requests near expiry followed by five immediately after it. That does not satisfy a rolling-minute guarantee.

The token bucket solved a different problem. A client could spend five tokens immediately, then spend another after 12 seconds of refill. That sixth request is valid for a burst-and-refill policy even though all five earlier requests are still inside the preceding minute.

| Implemented algorithm | Policy | State per active client |
| --- | --- | --- |
| Fixed window | Five per anchored 60-second window | One integer string |
| Sliding-window log | Five accepted events in the preceding 60 seconds | Up to five sorted-set members |
| Token bucket | Burst of five, then one token per 12 seconds | One two-field hash |

I chose the sliding log because it matched the requirement exactly. I discussed an approximate sliding-window counter and a leaky bucket, but did not implement them. Queueing and smoothing work with a leaky bucket would have been a different service.

## Low-level design: one decision, one script

For a sliding-window request, FastAPI constructs `rate_limit:sliding:{client}` and generates a unique request ID. It sends one Lua execution with the key declared in `KEYS` and the window, limit, and request ID as arguments.

Inside Redis, the script reads `TIME`, removes scores at or before `now_ms - 60000`, and counts the remaining members. If five remain, it rejects. Otherwise, it adds the new request ID with Redis Unix milliseconds as its score, then sets a 60-second idle expiry.

The effective interval is `(now - 60000 ms, now]`. Redis supplies a shared clock, so different API host clocks do not disagree about which requests remain in the window. This is still wall-clock time, not a claim of immunity to clock adjustments.

The unique member is important. If I used the timestamp as both score and member, two requests in the same millisecond could overwrite the same sorted-set member and be undercounted. Unique IDs preserve both events. They do not provide retry deduplication: a new attempt gets a new ID.

Lua keeps cleanup, counting, and insertion indivisible with respect to other Redis clients. Two concurrent calls cannot both observe four events and independently insert a fifth. Rejections add no event and do not refresh the sliding key's TTL, so rejected traffic cannot grow that client's history.

### Key schema and expiry

| Key pattern | Stored state | Expiry behavior |
| --- | --- | --- |
| `experiment:counter:{client}` | String integer | None; every call increments |
| `rate_limit:fixed:{client}` | String attempt count | First increment should set 60 seconds; unsafe crash gap can leave no TTL |
| `rate_limit:fixed:atomic:{client}` | String attempt count | First Lua increment sets 60 seconds |
| `rate_limit:sliding:{client}` | Sorted set: unique accepted IDs scored by Redis milliseconds | Allowed requests refresh 60 seconds; timestamps enforce the policy |
| `rate_limit:token:{client}` | Hash: integer strings `credit` and `last_ms` | Every attempt refreshes 60 seconds; credit calculation enforces the policy |

Each endpoint uses a separate key family. Fixed-window counters record attempts, including rejections. The sliding log records accepted decisions only.

For the sliding log, **expiry is cleanup, not the rate-limit algorithm**. The stored timestamps determine membership in the rolling window. After 60 seconds without an accepted event, deleting the entire key is safe because its history can no longer affect a decision.

The token bucket uses integer credit: 12,000 credits buy one token, capacity is 60,000, and elapsed Redis time refills one credit per millisecond. On each attempt, its Lua script reads `credit` and `last_ms`, computes and caps refill, conditionally consumes a token, and writes both fields. It clamps backward clock movement rather than refilling from a negative interval. An empty bucket returns 429 with `Retry-After` and `retry_after_ms`.

I observed 48,000 credits and four whole tokens after the first live token-bucket request. The fixed-size hash is cheaper than storing each event, but it enforces a different policy.

## The first bug: atomic commands were not an atomic rule

The unsafe fixed window issued `INCR`, then `EXPIRE 60` only when the returned count was one. Each command was atomic. The rule “every new counter gets an expiry” spanned both.

I reproduced the gap with `X-Simulate-Failure-After-Incr: true` on a fresh client. The endpoint returned 500 after the increment without sending the expiry. This modeled the state left by a crash; it did not actually crash the container. The counter existed with TTL `-1`. The next normal request incremented it to two and still did not set an expiry. Eventually that client would remain blocked until the key was removed or lost.

The atomic fixed-window version moved both operations into a small Lua script:

```lua
local count = redis.call('INCR', KEYS[1])
if count == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return count
```

This closes the API-side crash gap once Redis executes the script. It also corrected my assumption that Lua atomicity implied rollback. Redis prevents interleaving; it does not undo earlier writes if a later command raises a runtime error.

A lost response creates another boundary. Redis may finish a script before the API receives its result. Retrying can consume quota again. Atomicity protects the shared decision sequence, not exactly-once processing.

## The timeout that took eight seconds

I selected fail-closed behavior after considering what bypassing the limit would mean. That choice makes Redis availability part of API availability, so waiting time matters.

The first Redis outage request returned the expected 503, but took **7.83 seconds**. I suspected automatic retry backoff and disabled retries. The next request still took **8.22 seconds**, despite confirming zero retries in the live client.

The 200 ms connection and socket timeouts did not bound the whole dependency call. Docker service discovery or DNS was a plausible source of the delay, but I did not conclusively isolate it.

I changed the handlers to use the async Redis client and wrap the complete dependency operation in a **250 ms application deadline**. The next outage response took **0.212 seconds**. The final defaults are 200 ms for connection establishment, 200 ms for socket waiting, zero automatic retries, and 250 ms for the Redis operation as a whole.

That deadline begins around the dependency operation inside the handler. It does not cover the entire HTTP lifecycle, and the load test later made that distinction visible. I documented a `CLIENT PAUSE` slow-Redis experiment, but the record contains no measured result for it, so I do not count it as validation.

## What the load tests actually showed

My asynchronous `httpx` load generator used a semaphore to control concurrency. A shared-client mode tested contention on one quota; a unique-client mode exercised independent quotas. These were short local runs against one Uvicorn process and one Redis container.

| Mode | Requests / concurrency | HTTP results | Throughput | p50 / p95 / p99 |
| --- | --- | --- | --- | --- |
| Shared client, controlled | 100 / 10 | 5 × 200, 95 × 429 | 107.18 req/s | 62.0 / 93.4 / 630.8 ms |
| Unique clients, controlled | 100 / 10 | 100 × 200 | 130.25 req/s | 43.5 / 119.5 / 365.0 ms |
| Shared client, overload burst | 100 / 100 | 6 × 429, 94 × 503 | 67.99 req/s | 997.5 / 1196.2 / 1221.8 ms |

At concurrency ten, the shared-client result matched the expected five allowed and 95 rejected. At concurrency 100, no caller received 200, yet Redis contained exactly five accepted events. Logs showed dependency timeouts around 251–255 ms.

The important observation was the disagreement between HTTP outcomes and stored decisions. Some admissions were recorded without a successful response reaching the caller. A timeout means an **unknown outcome**, not evidence that Redis rolled back. The implementation remained conservative by returning 503 for uncertain calls, but could consume quota for requests whose callers saw an error.

Client-observed p99 exceeded the dependency deadline because it included scheduling, queueing, logging, and response handling outside that budget. The measurements did not isolate how much each contributed.

The roughly 130 req/s unique-client result is a local baseline, not a capacity claim. I did not run a sustained benchmark, hardware comparison, or distributed load generator. Production sizing would need repeated steady-state runs with CPU, memory, connection, and latency measurements.

### Behavior tests and harness failures

The final local suite passed **nine tests**, including real-Redis integration tests. The sliding-log test sent six requests and checked five allowed, one rejected, the sorted-set type, five unique members, and a positive TTL. Random client IDs and key cleanup isolated the test.

The token-bucket integration test sent ten concurrent requests and checked that exactly five were allowed. It then moved the stored timestamp back 24 seconds and checked `200, 200, 429`. That exercises refill arithmetic; it is not a measured 24-second waiting experiment.

An early pytest run could not import `app`; making the project root explicit in `pytest.ini` fixed the import path. The concurrent token test also hit `Event loop is closed` because a module-level async Redis client retained connections from an earlier `TestClient` loop. Creating and closing that test's client inside one loop fixed test isolation.

A GitHub Actions workflow exists, with a two-second operation deadline to tolerate shared-runner scheduling. The API default remains 250 ms. The source push succeeded, but the build record does not verify a hosted CI run.

## Redis operations changed the application's semantics

### Eviction can quietly grant a fresh quota

I initially preferred LRU to keep Redis accepting writes. In an isolated 4 MiB Redis lab, I inserted a rate-limit key with a ten-minute TTL and attempted 20,000 random 1 KiB writes. Under `allkeys-lru`, Redis reported **18,926 evictions**, 895 remaining keys, and the rate-limit key was gone before its TTL elapsed.

That is a correctness change: forgotten history looks like a new client. A TTL does not protect a quota key from eviction.

Repeating the fill under `noeviction` produced an OOM error while the existing rate-limit key survived; 916 keys remained. A later tiny write could still fit, so memory pressure was not a permanent all-writes-fail state.

I chose `noeviction` for the main instance to match fail-closed behavior. Its explicit configuration disables RDB and AOF and sets `maxmemory 64mb`. I confirmed those values after recreating Redis, then reran the nine-test suite successfully. The 64 MiB limit is a teaching ceiling, not a production sizing recommendation or a bound on total host memory.

### Recovery is a quota policy

I accepted fresh quotas after losing temporary Redis state. That limits the strict rolling guarantee to history retained by the running system; it does not survive a state reset.

Separate persistence labs made the distinction concrete. My first run used expiring keys that expired during a tooling delay, so it was inconclusive. I repeated it with non-expiring disposable keys:

| Lab configuration | Preparation | Observed after restart |
| --- | --- | --- |
| No persistence | Write key | Key absent |
| RDB with named volume | Write key, force `SAVE` | Value recovered |
| AOF with named volume | Write key, wait for local fsync | Value recovered |

The RDB and AOF values also survived container recreation. Redis must write persistence files, and those files must live on storage that survives replacement. These controlled results do not prove recovery of every acknowledged write under arbitrary failure.

### Replication did not give me automatic failover

In a separate primary/replica lab, one increment returned one on the primary and appeared as one on the replica. I stopped the primary, manually promoted the replica with `REPLICAOF NO ONE`, and the next increment returned two.

The replica was already caught up. I did not reproduce a lost write. This verified manual promotion in that case, not automatic recovery, client redirection, or zero data loss. A lagging promoted replica could forget recent quota usage. Coordinated failover would also need fencing and reconciliation before an old primary rejoined.

## Observability, scale, and the remaining boundary

I exposed HTTP request counts and durations, limiter decisions, and Redis-operation durations through `/metrics`. Labels cover bounded dimensions such as endpoint, status, algorithm, and outcome. Client and request IDs stay out of metric labels to avoid unbounded series growth; sliding-log decisions include them in structured JSON logs instead.

Metrics reset with each API process. I did not deploy a collector, dashboard, or tracing system. Multiple instances would need external scraping and aggregation to form a service-wide picture.

Scaling the API tier adds HTTP capacity but leaves every decision on the Redis node that owns the client's key. Active-client cardinality drives memory: each sliding client has a key and up to five events, while rejected traffic still consumes script work. Increasing the configured limit increases the log's memory and cleanup cost.

Client-based sharding is a possible next step because one client's history can remain on one shard. I did not implement it. Independent Redis nodes cannot simply provide an exact quota spanning all clients or regions without additional coordination.

The production boundary is explicit:

| Current limitation | What hardening would need to address |
| --- | --- |
| Caller-selected identity | Derive quota identity from authenticated credentials and constrain client/key cardinality |
| Disposable Redis history | Decide whether quota resets are acceptable; choose and test durability accordingly |
| One Redis in the application path | Coordinated failover, client discovery, fencing, and an explicit tolerance for replication lag |
| Unknown outcomes and fresh IDs on retry | Define retry semantics and add deduplication if repeated quota consumption is unacceptable |
| Local deadlines and short benchmarks | Set budgets from measured tails; validate overload, queueing, backpressure, and capacity on target infrastructure |
| Process-local observability and local networking | External metrics collection, alerts before memory exhaustion, log retention controls, and secured Redis access |

The fault-injection header and unsafe endpoint are learning tools. They would need to be removed or isolated before exposing a production service. These are gaps in this implementation, not completed deployment features.

## What I learned

The most useful decision was writing the policy precisely. “Five per minute” hides the difference between an anchored counter, a rolling history, and a refillable bucket. The data structure followed the guarantee.

I also learned to locate each guarantee at its actual boundary. Lua prevents concurrent interleaving but provides no rollback. A dependency deadline limits an await but does not bound HTTP latency. Fail-closed handles uncertainty by denying a response, yet cannot restore history Redis has already lost.

The operational experiments changed my design more than another endpoint would have. LRU looked like tuning until it erased a live quota. Persistence looked like a switch until I separated durable files from durable container storage. A successful replica promotion looked reassuring until I stated that the write had already replicated.

Finally, inspecting Redis alongside HTTP responses gave me a better account of what happened. Five stored events and zero successful responses were both true in the overload run. That mismatch made distributed uncertainty tangible—and made the limits of this small system much clearer.

## Implementation

Source repository: [syslab-distributed-rate-limiter](https://github.com/payasvaishnav/syslab-distributed-rate-limiter)

The repository contains the FastAPI implementation, Compose services, load generator, tests, and raw project notebook. The API runs locally through Docker Compose. There is no live deployment link because I did not publicly deploy the service.
