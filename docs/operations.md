# Operations

This document describes how to run the stack after setup.

## Check the stack

| Command | What it does | Time |
|---|---|---|
| `scripts/verify.sh --quick` | Checks statements, tables, queries, feeds, schemas and the MCP endpoint | About 30 seconds |
| `scripts/verify.sh` | Does the quick checks, then produces one record and waits for the served figure to include it | About 3 minutes |

Each check uses the real CLI or the real query endpoint. The script exits with a status that is not zero if a check fails.

The full check adds 1,000 lots to the verification client 90000. It then produces the opposite record, so the client goes back to its figure.

## Before a session

1. Run `scripts/verify.sh --quick`.
2. Open the screen.
3. Press **Reset**.
4. Wait until client 4417 shows 81%. This takes up to 2 minutes.

## Start a run again

Use **Reset** on the screen. Reset produces the opposite of each fill, and the book goes back to its opening figures at the next commit.

Do not rebuild the stack to start a run again. After a rebuild, `client_exposure` reads all positions again and serves partial totals for about four minutes.

## Rebuild

Rebuild only a stack that does not work.

1. Run `scripts/clear.sh`.
2. Run `scripts/regenerate.sh`.
3. Run `scripts/verify.sh`.

A rebuild does not change the statement names, so the screen needs no change and no deploy.

`scripts/regenerate.sh` keeps a statement that runs or is complete. Run `scripts/clear.sh` first, or the rebuild keeps the old seeds.

`scripts/regenerate.sh` does not finish until the book is correct. It waits for these conditions.

- The eight story clients are the top of the book.
- The verification client has a row.
- A client traded in the last four minutes.

The script creates the risk agent only after the book is correct. If the agent starts earlier, it reads the partial totals as crossings.

`scripts/regenerate.sh --no-gen` builds the stack with no Datagen connectors.

## Stop the cost

The stack bills while it runs. An earlier account measured about $93 each day with all parts running.

| Part | Cost each day |
|---|---|
| Flink statements | $65.50 |
| Kafka cluster | $18 |
| Lightning Tables | $7 to $9 |
| Connectors | $1.70 |

Run `scripts/clear.sh` after the last session. It stops all costs except the cluster. Read the safety section of `docs/setup.md` first.

A pause of the Flink statements may also reduce the cost. This is not tested with `client_exposure` as a materialized table. Do not use a pause before a session unless you tested the resume.

## Normal behaviour that looks like a fault

- **The figure does not move for up to a minute after a fill.** Flink commits about once each minute. The figure moves at the next commit.
- **A feed record takes about 90 seconds.** It waits for two commits.
- **The escalation panel shows "threshold check" as the author.** The risk agent wrote no note in 150 seconds, or the Worker cannot read `client_escalations`.
- **A Lightning Table reports `ACTIVE` and rejects a query.** One table rejected queries for 20 seconds after it reported `ACTIVE`. `scripts/verify.sh` therefore tests a real query.
- **A statement stays `PENDING`.** The compute pool has no free CFU.
- **The console links for Flink statements open no page.** The stack has statement names with a time stamp, from an earlier version of the scripts. Set `DEMO_STATEMENT_NAME` in `.env` to the old pattern, for example `cm-{label}-232724`, and run `scripts/deploy.sh`. Remove the line after the next rebuild.

## Look at the screen

After a change to the screen, look at the result in a browser. Tests do not find layout faults.

`scripts/shoot.sh` takes a screenshot of the local Worker and writes it to `artifacts/`. It needs the `aside` CLI and macOS. If you do not have `aside`, open the page in a browser.
