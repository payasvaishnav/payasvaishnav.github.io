---
title: "Outage[0]: Microsoft 365"
date: 2026-12-11
published: true
type: Original
description: The engineering behind the Microsoft outage, and the lessons in it.
---

This post breaks down the November 2026 Microsoft 365 outage: a **lock contention** bug (a classic multithreading problem), how it spread and how it was fixed. We'll start from absolute first principles and go in a flow, so each idea connects naturally to the next: from gateways to race conditions, locks and cascading failures. We'll end with engineering lessons and best practices you can carry into the systems you build.

\* *All data and figures in this writeup are referenced from sources over the internet, listed in the References section.*

## What happened

On November 12, 2026, Microsoft 365 broke worldwide for almost 24 hours. Most users couldn't get into their email, and parts of Teams, SharePoint and other apps went down with it.

The root cause was **lock contention** in the **gateway servers**, which sit in front of these apps and receive every request. The buggy change had been rolling out to production since July. It only broke when traffic got high enough for threads to start piling up on the same lock, and from there the failure spread across the world.

At its worst, more than **80% of the gateway servers** in North America had stopped responding.

To see how one bug did all that, let's start with what happens when you open your email.

## Gateways

Your inbox doesn't live on your laptop. It lives on a server in a Microsoft data center. So when you open Outlook, your app sends a **request** ("show me my inbox") and a server sends back a **response**.

But one server can only handle so many requests, and Microsoft 365 has hundreds of millions of users. So they need a huge number of servers. Now which one should your request go to? And what if that one is dead?

Your laptop shouldn't have to figure this out. So we put something in the middle, called a **gateway**.

```text
                          ┌──► Email servers
You ───► [ Gateway ] ─────┼──► Teams servers
                          └──► SharePoint servers
```

Every request hits the gateway first, and it does three things:

1. Sets up a secure, encrypted connection with you.
2. Picks a healthy server and forwards your request to it.
3. Stops sending traffic to servers that are broken.

One machine can't do this for everyone either, so the gateway is itself a large group of servers, all running the same code. This also makes it a scary place to have a bug. If the gateway servers freeze, your inbox is still there, safe on a perfectly healthy server. You just can't reach it. And that is what happened. To see why they froze, we need to look inside one of them.

## Lock contention

A server's CPU has multiple **cores**. Think of each core as a worker. With 8 cores, it can work on 8 requests at the exact same moment. Servers make use of this through **multithreading**, where work is split into many **threads** that run side by side on these cores.

This is great until two workers need to update the same thing. Say the server keeps a count of open connections, and it's currently 5. Two new connections arrive together:

```text
Worker A reads 5
Worker B reads 5
Worker A writes 6
Worker B writes 6      <- should be 7
```

This is called a **race condition**. The fix is a **lock**: only the worker holding it can touch the count, and everyone else waits for their turn.

```text
on new connection:
    lock.acquire()                  # wait until the lock is free
    connections = connections + 1   # only one worker can be here
    lock.release()                  # let the next worker in
```

Now the count is always correct. But we paid for it, because while one worker holds the lock, the others who want it are doing nothing useful.

Suppose every request needs this lock for 1 ms. Then only 1,000 requests can pass through it each second. It doesn't matter if you have 8 cores or 64. Extra cores just make the queue longer.

```text
Core 1  ──┐
Core 2  ──┤
Core 3  ──┼──► [ Lock ] ──► one at a time
  ...     │
Core 64 ──┘
```

This pile up is called **lock contention**. It can even get worse with more cores, since waiting cores often burn CPU checking whether the lock is free yet.

Microsoft's bug was of this kind, inside a Windows process on the gateway servers that handles incoming connections. (The snippet above is only an illustration, their code isn't public :)) With normal traffic the lock was mostly free, so nothing looked wrong for months. With heavy traffic, work arrived faster than it could get through, and the servers stopped responding.

It also hit newer servers with more cores harder. Microsoft's test labs ran on older hardware, so testing never caught it.

So now we have some frozen gateway servers. But there are many more healthy ones. Shouldn't they save the day?

## Cascading failure

Normally, yes. When a server stops responding, the gateway system notices and sends its traffic to the healthy ones. But that traffic doesn't disappear. Someone else has to handle it.

Say 10 servers share 700 requests per second, and each one starts choking above 100. (These numbers are made up to keep the math easy.)

```text
10 servers    70 each     all good
 8 servers    87 each     still good
 8 servers   106 each     150 extra requests arrive, now over the limit
 7 servers   121 each     one freezes, the rest get its share
 6 servers   141 each     another one freezes, even faster this time
```

Every server that freezes makes the others more likely to freeze. This is a **cascading failure**.

```text
Server freezes ──► Its traffic moves to others ──► They get more load
      ▲                                                    │
      └────────────────────────────────────────────────────┘
```

On November 12, three things pushed the load over the limit:

1. About 14% of gateway capacity was already offline. There was enough spare room, so this was fine on its own.
2. Earlier that day, Teams traffic had **failed over** (switched to a backup path) onto the same gateway that email used.
3. North America hit its peak hours.

Together, that was enough to trigger the lock contention. Servers froze, their traffic got rerouted, and the servers receiving it were running **the exact same bug**. The safety mechanism was now spreading the failure.

It didn't stay in North America either. When a region started running out of healthy servers, its traffic was redirected to other regions, which had the same bug. About two hours after the broad failures began, servers in every region were affected.

Okay, so just restart them, right?

## Thundering herd

Not so fast. While the servers were down, users didn't stop trying. Millions of Outlook and Teams apps were still knocking on the door, retrying again and again.

Now you bring one server back up. What does it see? Everyone, all at once.

```text
Server restarts ──► All the waiting traffic hits it ──► It freezes again
       ▲                                                      │
       └──────────────────────────────────────────────────────┘
```

This is called a **thundering herd**. The server that just recovered is the only open door, so the whole crowd runs through it.

The way out is to let people in slowly. A server accepts only as much as it can handle and tells the rest to try again later. This is called **admission control**.

```text
on new request:
    if active_requests < limit:
        accept()
    else:
        reject("try again later")
```

It sounds rude, but serving some users is much better than crashing and serving none.

Microsoft's engineers had to bring things back in a controlled way:

1. Moved Teams, SharePoint, OneDrive and Office traffic to a second set of gateways.
2. Turned off some of the automatic traffic redirection.
3. Took large groups of servers out of service, restarted them, applied the fix and restarted them again.
4. Put each group back into service, then moved on to the next.

The fix itself was to undo the change from July. So why did it take so long? A change that old is hard to suspect, so finding it took hours. The usual quick **rollback** couldn't reverse it either, and every server had to be repaired.

Email took the longest to recover. Teams and SharePoint had moved to the second set of gateways early on, while Exchange (the email service) was still stuck with the broken one.

## Lessons

**1. Copies are not backups against bugs.** Extra servers help when one of them has a hardware problem. If they all run the same bug, they can all fail the same way. And code that has run fine for months can still have one, it just hasn't met the right conditions yet.

**2. Check where the traffic goes.** Failover only works if the destination has room for the extra load. Otherwise you've just moved the problem and made it bigger.

**3. Test on what you run in production.** Microsoft tested on older hardware with different traffic, so the bug never showed up. Your test setup should match the real machines and the real load.

**4. Limit the blast radius.** Split your system into smaller isolated groups, so that when one breaks, the rest keep working. And test that those walls hold.

**5. Plan how you'll come back up.** Restarting a system that is completely down is its own problem. Add admission control and ramp traffic up slowly, before you need it.

## References

- [Microsoft's Post Incident Report (copy hosted by 365Fanatic)](https://www.365fanatic.com/wp-content/uploads/2026/11/postincidentreport-mo1550821.pdf)
- [Charles Lamanna, Microsoft EVP, on the root cause (X)](https://x.com/clamanna/status/2122209697226948729)
- [2026 Microsoft outage (Wikipedia)](https://en.wikipedia.org/wiki/2026_Microsoft_outage)
