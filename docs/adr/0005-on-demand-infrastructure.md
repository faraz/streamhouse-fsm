# 0005: The stack does not run all the time

## Decision

The team builds the Confluent stack for a block of sessions and clears it after the last one. Between runs in a block, the presenter uses Reset and does not rebuild.

## Reason

The stack bills while it runs, with or without a viewer.

- Flink statements bill for each minute that they run.
- Lightning Tables bill while a producer writes, with no query necessary.
- The measured cost was about $93 each day.

A rebuild is slow. It takes six minutes or more, and `client_exposure` then serves partial totals for about four minutes. Reset is one more record on the live stack and takes effect at the next commit.

## Effects

- `scripts/clear.sh` and `scripts/regenerate.sh` are tested paths, not emergency tools.
- `scripts/regenerate.sh` does not finish until the book is correct.
- Reset must work on the live stack. `worker/reset.ts` computes the opposite of each fill from the served `positions` table.
- A pause of statements may reduce cost for a short interval. It is not tested since `client_exposure` became a materialized table.
