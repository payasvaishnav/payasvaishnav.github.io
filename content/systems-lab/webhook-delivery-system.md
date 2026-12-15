---
title: "Design Notes - Webhook Delivery System"
description: "Building an at-least-once webhook delivery system on Go and PostgreSQL: what I decided, why, and what broke along the way."
---

> I built this system with AI assistance. This design note is my curated reading of the Claude build transcript, shaped by the documentation and notes I kept along the way.

## The problem

When a payment succeeds, a platform like Stripe has to tell the shop (say, an online store like Myntra) by calling a URL the shop registered. That call is a **webhook**.

The obvious approach, POSTing to Myntra the instant the payment happens, fails in three ways:

- Myntra is down: the event is lost.
- Our server crashes mid-send: the event is lost, and we never know.
- Myntra is slow: the payment flow waits on a server we don't control.

The real problem is **reliably delivering messages to servers you don't control.** *(Stripe and Myntra are only illustrations here, not descriptions of their internals.)*

## Requirements

**Functional:** shops register a URL, the platform submits events, every subscribed shop receives each event, failures are retried, operators can inspect and replay.

**Non-functional:**

| Goal | What it means |
|---|---|
| Durable | An accepted event is never lost |
| Fast to accept | The platform doesn't wait for shops |
| At-least-once | An event may arrive twice, never zero times |
| Isolated | Each shop's retries and failures are tracked separately |
| Secure | Authenticated callers, signed deliveries, encrypted secrets, no calls into our own network |

Out of scope: ordering guarantees, multi-region, metrics.

## Three first principles

1. **Save, then send.** Write the event to disk before any delivery attempt. A crash then costs time, not data.
2. **The network lies.** After a timeout you can't know whether the shop got the message. So deliver *at least once*, and give every event an ID so the shop can ignore repeats. (Exactly-once isn't achievable.)
3. **Failure is normal.** Retry with growing delays, give up eventually, and let a human replay.

## The design

![Life of an event](/webhook-delivery/flow.png)

Following one event, with Myntra:

1. The payment service sends us "payment succeeded".
2. The API saves the event, plus one to-do row per subscribed shop, in a **single database transaction**, then replies at once. Writing the work list in the same transaction as the event is the **transactional outbox** idea: there is never an event without its deliveries, or deliveries without their event.
3. The dispatcher claims due rows from the queue.
4. It signs each message with Myntra's secret and POSTs it, with a 10 s timeout.
5. A 2xx marks the row `delivered`. A timeout or 5xx schedules a retry. A permanent error, or the 8th failure, marks it `failed`.

The [full diagram](/webhook-delivery/hld.png) adds auth, idempotency keys, the private-address guard and replay.

## When a delivery fails

Not every failure deserves a retry. Retrying only helps if the problem might go away:

| Outcome | What happens | Why |
|---|---|---|
| 2xx | `delivered` | Done |
| Timeout, connection error, 5xx, 429 | Retry later | The shop may recover |
| Any other 4xx, a redirect, a blocked address | `failed` at once | Sending the same thing again gets the same answer |

**Exponential backoff** means each wait is longer than the last, so a struggling shop isn't hammered while it recovers. Ours: 30 s, 1 min, 5 min, 30 min, 2 h, 5 h, 10 h, then give up (about 18 hours in total). **Jitter** adds up to 10% of random delay, so thousands of retries don't all fire in the same second.

A row that ends as `failed` is kept, with its last error, and an operator can replay it. That makes the table its own **dead-letter queue**: the parking place for messages that ran out of retries. It also handles **poison messages** (ones that can never succeed): they fail fast or get a bounded number of tries, so they can't block the rest of the queue.

## Why at-least-once, and why idempotency

After a timeout there are two possibilities: the shop got the message, or it didn't. We cannot tell which. So there are only two honest choices:

- **Send again:** if the shop did get it, it arrives twice. This is *at-least-once*.
- **Don't:** if the shop didn't get it, it's lost. This is *at-most-once*.

For payments, a duplicate is far cheaper than a lost event, so we send again. *Exactly-once* would need both sides to agree atomically over a network that can drop any message, which can't be guaranteed. What we do instead is make duplicates harmless.

**Idempotent** means doing something twice has the same effect as doing it once. Two places need it:

- **The shop:** every delivery carries a stable `Webhook-Event-Id`. The shop records the IDs it has handled and ignores repeats.
- **Us:** the caller sends an `Idempotency-Key` when submitting an event. If its own request times out and it retries, we return the original event instead of creating a second one.

## Security, from the attacker's side

- **Can a stranger submit events?** Every API route checks an API key.
- **Can someone forge a webhook to the shop?** Each delivery is signed with HMAC and a secret only we and the shop know. A plain shared token in a header could be copied by anyone who sees one request. A signature proves we know the secret without sending it, and it covers the body, so tampering breaks it.
- **Can someone replay an old, genuine webhook?** The timestamp is part of the signed text, and the shop rejects old ones. We re-sign on every attempt, so a retry hours later isn't rejected as stale.
- **Can a shop trick us into attacking our own network?** A customer picks the URL, so it could point at `127.0.0.1` or a cloud metadata address. This is **SSRF** (server-side request forgery). The dialer checks the IP address *at connection time*, after DNS, so a hostname that changes its answer can't slip through. Redirects aren't followed either.
- **What if the database leaks?** We must keep each secret to sign with it, so we can't just hash it. Secrets are encrypted (AES-256-GCM), and the key lives outside the database.

## Decisions (ADRs)

An **Architecture Decision Record** is a short note: the situation, the decision, the alternatives rejected, the consequences. Writing them *before* the code turns accidental choices into deliberate ones. The key ones (all of them are in [docs/adr](https://github.com/payasvaishnav/syslab-webhook-delivery-system/tree/main/docs/adr)):

| Decision | Chose | Rejected | Cost |
|---|---|---|---|
| Queue | Postgres rows | Kafka: no built-in delayed retry, more to run | Lower throughput ceiling |
| Concurrency | Pool of 50 workers | One goroutine per event: unbounded load | A slow shop can occupy workers |
| Retries | Exponential backoff + jitter, 8 tries (about 18 h) | Fixed interval, or forever | Late events after long outages |
| Guarantee | At-least-once + event ID | Exactly-once: impossible | Receivers must dedupe |
| Signing | HMAC-SHA256 over `timestamp.body` | Shared token | We store secrets, so we encrypt them |
| Fan-out | One delivery row per (event, shop) | One row per event | More writes |
| Time | The database's clock only | Each server's clock | A clock jump delays work |

**When I'd pick something else for the queue:**

- **Kafka:** when volume is very high, several independent systems need to read the same stream, or order per key matters. You'd have to build delayed retries yourself, typically with retry topics.
- **SQS:** when you're on AWS and don't want to run a queue on a database. It has dead-letter queues built in, and its *visibility timeout* is the same idea as our lease. Its per-message delay is capped at 15 minutes, so our longer waits would need re-enqueueing.
- **Postgres (my choice):** when volume is modest (thousands per second, not millions), you want to inspect and replay with plain SQL, and you want the event and its queue rows saved in one transaction.

## A little Go, for anyone new to it

- **Goroutine:** a very cheap thread. `go f()` runs `f` concurrently. You can run thousands.
- **Channel:** a typed pipe between goroutines. `ch <- x` sends, `<-ch` receives. On an unbuffered channel, a send waits until someone receives.
- **`for d := range jobs`:** keeps receiving from the channel until it's closed.
- **`context`:** a value passed down the call chain to carry a deadline or a cancel signal. This is how the 10 s timeout and clean shutdown work.

## The code, in three snippets

**Claim work without two workers colliding** (simplified):

```sql
UPDATE deliveries
SET attempts = attempts + 1,
    scheduled_at = now() + make_interval(secs => 60)   -- the lease
WHERE id IN (
  SELECT id FROM deliveries
  WHERE status = 'pending' AND scheduled_at <= now()
  ORDER BY scheduled_at LIMIT 50
  FOR UPDATE SKIP LOCKED                                -- skip rows others hold
);
```

The lease is the crash-recovery trick: if the worker dies, the row is due again in 60 seconds.

**A fixed worker pool** (Go, simplified):

```go
jobs := make(chan Delivery)
for i := 0; i < 50; i++ {
    go func() { for d := range jobs { deliver(d) } }()
}
for _, d := range claimedBatch {
    jobs <- d // blocks until a worker is free: natural back-pressure
}
```

**Back-pressure** means that when consumers are slower than producers, the producer is made to wait instead of piling up work. Here the claim loop stops when all 50 workers are busy, so we never take on more than we can do. Unclaimed rows just wait safely in the database.

**Signing:**

```go
func sign(secret, timestamp string, body []byte) string {
    mac := hmac.New(sha256.New, []byte(secret))
    mac.Write([]byte(timestamp)); mac.Write([]byte(".")); mac.Write(body)
    return "v1=" + hex.EncodeToString(mac.Sum(nil))
}
```

The shop recomputes this with its secret and rejects old timestamps, which stops forged and replayed requests.

## Proof it works

- **Crash test.** I hard-killed the server mid-delivery. The row stayed `pending`, and after the lease expired it was delivered on attempt 2. The shop received the event twice with the same `Webhook-Event-Id`: at-least-once, observed rather than theorised.
- **Load test.** 2,000 deliveries (1,000 events to 2 shops that each take 20 ms to answer) finished in about 1.4 s. Every shop got every event exactly once, and concurrency never exceeded 50.
- **A bug that wasn't.** Two timing tests failed about one run in twenty. The cause was the Docker VM's clock running about 3% fast and jumping back about 0.9 s. Wall clocks drift, so schedule against one clock (the database's).

## Limits, and how it would scale

**Known gaps:** the **noisy neighbour** problem: separate rows isolate each shop's retries, but all shops share the same 50 workers. One very slow shop can fill them and make everyone else wait behind it (**head-of-line blocking**). The fix is per-shop concurrency caps and a circuit breaker that stops calling a shop that keeps failing. Also: no ordering; no metrics or alerting; one Postgres is a single point of failure; no key rotation for secrets; old rows are never cleaned up.

**To scale 100x:** run many dispatchers (already safe thanks to `SKIP LOCKED`), partition and expire old rows, move the queue to Kafka or SQS when one database can't keep up, and shard by customer.

## Implementation

Source repository and ADRs: [syslab-webhook-delivery-system](https://github.com/payasvaishnav/syslab-webhook-delivery-system)

The repository contains the Go server (API and dispatcher), a fake customer server for testing, the database schema, tests, and the architecture decision records. Postgres runs locally in Docker. There is no live deployment link because I did not publicly deploy the service.
