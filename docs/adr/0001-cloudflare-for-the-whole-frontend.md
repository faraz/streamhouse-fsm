# 0001: Cloudflare hosts the screen and its API

## Decision

One Cloudflare Worker serves the built screen and all API routes.

## Reason

The server side never uses the Kafka protocol. It reads through the Lightning Tables SQL endpoint over HTTPS. It writes through the Kafka REST produce API over HTTPS. A Node.js runtime is therefore not necessary, and a Worker is sufficient.

One platform holds the screen and the API, so one deploy covers both.

## Effects

- The free plan allows 10 milliseconds of CPU for each request. Time that the Worker waits on the network does not count. The Worker therefore runs its queries at the same time and computes very little.
- The free plan allows 100,000 requests each day. The screen therefore calls one combined route, and only while the tab is visible.
- The query endpoint documents no CORS support. The browser never calls Confluent directly.
