# Architecture

This document describes how the demo works. Read `GLOSSARY.md` first if a term is new.

## The question

The demo answers one question: what is this client's exposure right now, across everything?

The screen has two modes.

- **Before mode** shows the answer as a desk gets it today. Six systems hold six parts of the answer, and each part has a different age. The result has no age stamp.
- **Streamhouse mode** shows the same question answered from one governed record. Each answer states its age.

Streamhouse mode reads Confluent Cloud live. Before mode is a script. The six legacy systems do not exist, so the script gives fixed values for their ages and for the nightly copy. The true figure in Before mode is the live figure.

## The data path

```mermaid
flowchart LR
  subgraph SRC["Producers"]
    DG["Datagen connectors (2)"]
    SEED["Seed records"]
    WP["Worker produce routes"]
  end
  subgraph RAW["Raw topics"]
    RT["raw_trades"]
    R6["Six shaped raw topics"]
    RE["raw_events"]
  end
  subgraph FLINK["Flink"]
    NORM["Normalizers (8)"]
    GUARD["Flink guards (2)"]
    EXP["client_exposure (materialized table)"]
    XING["exposure_crossings (materialized table)"]
    AGENT["risk_agent (Streaming Agent)"]
  end
  subgraph SERVED["Served tables (Lightning Tables)"]
    POS["positions"]
    DLQ["positions_dlq"]
    CE["client_exposure"]
    ESC["client_escalations"]
  end
  subgraph EDGE["Cloudflare Worker"]
    SNAP["/api/snapshot"]
    ASK["/api/ask (the analyst)"]
  end
  SCREEN["Screen (React)"]

  DG --> RT
  SEED --> R6
  WP --> RE
  RT --> NORM
  R6 --> NORM
  RE --> NORM
  R6 --> GUARD
  RE --> GUARD
  NORM --> POS
  GUARD --> DLQ
  POS --> EXP
  RE --> EXP
  EXP --> CE
  EXP --> XING
  XING --> AGENT
  AGENT --> ESC
  POS --> SNAP
  DLQ --> SNAP
  CE --> SNAP
  ESC --> SNAP
  CE -. "MCP" .-> ASK
  SNAP --> SCREEN
  ASK --> SCREEN
  SCREEN --> WP
```

The path has five stages.

1. Producers write records to eight raw topics.
2. Flink changes each raw record into one shape and writes it to `positions`.
3. Flink keeps one exposure figure for each client in `client_exposure`.
4. Lightning Tables serve four topics to SQL queries and to MCP.
5. A Cloudflare Worker queries the served tables and gives the result to the screen.

## Stage 1: producers and raw topics

All records are synthetic. Nothing connects to a system of record (ADR 0004).

| Raw topic | Shape | Producer | Format |
|---|---|---|---|
| `raw_mq_intraday` | Message with a time | One seed record | Avro |
| `raw_venue` | Loose fields, no time | One seed record | Avro |
| `raw_desk_sheet` | Text cells from a spreadsheet | One seed record | Avro |
| `raw_custodial` | Fixed-width columns, money in cents | One seed record | Avro |
| `raw_clearing` | A printed total only | One seed record | Avro |
| `raw_book_of_record` | Change records with a change type | One seed record | Avro |
| `raw_trades` | Live trades | Two Datagen connectors | Avro |
| `raw_events` | The presenter's events | The Worker, through the Kafka REST API | JSON Schema |

The first six topics are the **shaped sources**. They exist to show six systems that disagree about shape. `scripts/regenerate.sh` writes one seed record to each shaped source. That record registers the schema, and Flink then maps the topic to a table. No producer writes to the shaped sources after the rebuild.

`raw_trades` keeps the book in motion. Its two connectors are in `connectors/`.

- `gen-trades` writes buys and sells for clients 10000 to 13999, at most 1.5 seconds apart.
- `gen-onboarding` writes buys for clients 14000 to 17999, at most 4 seconds apart. These clients enter the book on their first trade.

`raw_events` holds the narrative events: the fill, the fat finger and the reset. The Kafka REST API does not use Schema Registry. The Worker therefore frames each record itself: a zero byte, the schema id in four bytes, then the JSON text. This is the reason `raw_events` uses JSON Schema and not Avro. The code is in `worker/produce.ts`.

The Avro schemas for the raw topics are in `terraform/schemas/`. `scripts/regenerate.sh` reads them from that directory.

## Stage 2: normalization and the Flink guard

Flink SQL statements are in `sql/`, in three directories: `platform/`, `prebuilt/` and `labs/`. `sql/README.md` describes the three groups. The number in each file name gives its place in the data path, and `sql/statements.tsv` sets the order. The numbers below are those file numbers.

`positions` is an append-only table. Each row is one fact.

| Column | Meaning |
|---|---|
| `client_id`, `symbol`, `quantity`, `price` | The position record |
| `notional_usd` | Quantity multiplied by price, with no contract multiplier |
| `event_time` | The time on the record, or the arrival time if the source sent none |
| `source` | The feed that sent the record |
| `ingest_lag_ms` | How stale that feed was on arrival, a constant for each source |

Eight **normalizers** (`10`, `12` to `17`, `19`) each read one raw topic and write to `positions`. Each normalizer accepts a record only if its quantity is 50,000 lots or less. Statement `15` is the exception: a clearing total has no quantity.

Two **Flink guards** (`11`, `18`) are the opposite branch for `raw_mq_intraday` and `raw_events`. A guard writes a record above 50,000 lots to `positions_dlq` with a reject reason. The other five bounded normalizers drop such a record and write no dead letter.

The environment has Stream Governance Essentials. Data quality rules need Stream Governance Advanced. The guard therefore does this work in Flink, and the screen labels it "Flink guard", not "quality rule".

Seed statements (`04` to `08` and `sql/platform/generated/`) write the opening book.

- The eight **story clients** have four-digit ids. Client 4417 is the breach. Client 7405 is the false block.
- 8,000 generated clients, 10000 to 17999, each have a limit. 4,000 of them have an opening balance.
- Client 90000 is the **verification client**. No feed writes to it, so a test can assert its figure to the dollar.

`scripts/generate-book-seed.mjs` writes the files in `sql/platform/generated/`. The story clients, the verification client and the numbers of the story are in `story/brokerage.json`.

## Stage 3: the exposure figure

`client_exposure` (`sql/labs/20`) is a materialized table. It holds one row for each client. The table and the continuous query that maintains it are one object.

| Column | Meaning |
|---|---|
| `client_id` | The key |
| `exposure_usd` | The sum of `notional_usd` for the client |
| `limit_usd` | From `client_limits` |
| `limit_util_pct` | Exposure as a percentage of the limit, stored |
| `prev_limit_util_pct` | The percentage before the latest change |
| `last_symbol`, `last_quantity`, `last_source`, `last_notional_usd` | The record that made the latest change |
| `as_of` | The newest event time in the figure |

Three properties of this table matter.

- **The percentage and the time are stored columns.** A Lightning Table sorts and filters on columns. It does not join or aggregate. The book query sorts on `limit_util_pct`.
- **The row carries its own last change.** The crossing filter and both agents read the change from the row. They do not read `positions`, which a different statement commits at a different time.
- **Presenter events take one hop.** The query reads `positions` and also reads `raw_events` directly. It excludes the presenter's event kinds from the `positions` branch, so it counts each event one time.

If you add a new kind of presenter event, add it to the exclusion list in `sql/labs/20`. If you do not, the query counts the event two times. The convergence test in `scripts/verify.sh` finds that error.

## Stage 4: the risk agent

The risk agent writes a note when a client crosses 85% of its limit. It runs only on a crossing (ADR 0006).

1. `exposure_crossings` (`sql/labs/33`) is a materialized table. It filters the changelog of `client_exposure`: below 85% before the change, 85% or above after it.
2. `risk_model` (`sql/platform/30`) is a Claude model that Confluent hosts. It needs no API key.
3. `risk_agent` (`sql/labs/32`) is a Flink Streaming Agent with a prompt and no tool. It writes from the crossing row only.
4. `sql/labs/36` gives each crossing to the agent with `AI_RUN_AGENT`. It writes the note to `client_escalations`.

`exposure_crossings` starts from the current time, so a rebuild does not create crossings from old data. Statement `36` reads uncommitted records from the latest offset. This keeps the path short. `client_exposure` stays exactly-once.

The Worker has a fallback, the **threshold check** (`worker/threshold.ts`). It escalates a client that is at 85% or above and changed in the last ten minutes. The fallback waits 150 seconds for the agent's note. It acts immediately if the Worker cannot read `client_escalations`. Each escalation on the screen names its author.

## Stage 5: the served tables

Four topics are Lightning Tables: `client_exposure`, `positions`, `positions_dlq` and `client_escalations`. The screen and the analyst read these tables and nothing else.

A Lightning Table has these limits.

- It serves one topic and is read-only.
- It rejects joins, aggregates and `GROUP BY`.
- It supports filters, `ORDER BY` and `LIMIT` on stored columns.
- A query returns at most 200 rows.
- A table over a topic with no records reports `ACTIVE` and rejects queries. The rebuild writes one record to such a topic first.

There are two ways to read a Lightning Table.

- **SQL over HTTPS.** `POST` to `https://sql.<region>.aws.confluent.cloud/query/v1` with a Global API key. The catalog is the environment id. The database is the cluster id. The code is in `src/data/query.ts`.
- **MCP.** The Real-Time Context Engine is an MCP server with three tools: `listTopics`, `getMetadata` and `queryData`. It has no tool for a specific question. The client code is in `worker/mcp.ts`.

Each Lightning Table has a description of at most 256 characters. This description is the only documentation that an MCP agent gets for a topic. The descriptions are in `scripts/regenerate.sh`.

## The Worker

One Cloudflare Worker (`worker/`) serves the built screen and its API (ADR 0001). The Worker holds all credentials. The browser holds none.

| Route | Purpose |
|---|---|
| `GET /api/snapshot?client=<id>` | Runs seven queries at the same time and returns one combined result |
| `POST /api/ask` | Runs the analyst and streams each step as a server-sent event |
| `POST /api/fill` | Produces a fill of 5,000 lots to `raw_events` |
| `POST /api/fat-finger` | Produces a record of 2,400,000 lots, which the guard rejects |
| `POST /api/reset` | Produces the opposite of all earlier fills |

The Worker keeps no state between requests. Reset reads the earlier fills and resets from `positions`. It refuses if there are 200 or more rows, because the table returns no more than 200.

All `/api/` routes require the `x-demo-gate` header. The gate value is in the client bundle. It stops casual traffic and is not a security boundary.

### The analyst

The analyst (`worker/agent.ts`) answers a question that a person types (ADR 0003). The Worker calls the Anthropic API and gives the model the three MCP tools. The model lists the topics, reads a schema, writes its own SQL and states the age of its answer. The loop stops after eight turns.

The analyst and the risk agent are different agents.

| | The analyst | The risk agent |
|---|---|---|
| Runs in | The Worker | Flink |
| Starts when | A person asks | A client crosses 85% |
| Model access | Anthropic API key | Confluent-hosted model |
| Reads | Served tables through MCP | The crossing row |
| Writes | An answer on the screen | A row in `client_escalations` |

## The screen

The screen (`src/`) is a React application that Vite builds.

- **One seam.** The screen talks to an `ExposureSource` (`src/data/types.ts`) and to nothing else. `LiveSource` (`src/data/live.ts`) calls the Worker.
- **One poll.** `src/useDesk.ts` calls `/api/snapshot` at intervals of 2 seconds, and only while the tab is visible. The Cloudflare free plan allows 100,000 requests each day.
- **Before mode.** `src/data/before.ts` applies the script to the live snapshot.
- **The simulator.** `src/data/simulator.ts` is a second `ExposureSource` that needs no network (ADR 0002). The contract tests in `src/data/__tests__/` run against the simulator and the live source. Add `?source=simulator` to the address to see the screen without an account.
- **The tour.** `src/ui/Tour.tsx` holds eleven steps. Each step sets the mode, the client and the panels to point at.
- **Console links.** `src/ui/console.tsx` builds the addresses of Confluent Cloud console pages. Each Flink statement has a fixed name, `fsm-` and its label from `sql/statements.tsv`. The Worker sends the name pattern with each snapshot, so a rebuild needs no change to the screen.

If a snapshot call fails, the screen keeps the last live snapshot and states its age. It does not change to the simulator.

`src/reactbits/` holds components copied from React Bits. Do not edit their logic.

## Timing

Flink commits a transaction about once each minute under exactly-once. A Lightning Table shows only committed records, and it shows them within 100 milliseconds of the commit.

| Event | Time to the served figure |
|---|---|
| A presenter event (fill, reset, the verification record) | One commit, up to 60 seconds. Measured: 11 to 56 seconds. |
| A feed record through `positions` | Two commits, about 90 seconds |
| The risk agent's note | 30 to 90 seconds after the fill, 150 seconds at most |
| The analyst's answer | About 40 seconds |

A delay of this size is normal. It is not a fault.

## Credentials

| Credential | Holder | Purpose |
|---|---|---|
| Global API key | Worker, scripts | Queries Lightning Tables and calls MCP |
| Kafka API key | Worker, scripts, connectors | Produces records |
| Schema Registry API key | Scripts | Registers schemas |
| Anthropic API key | Worker | Runs the analyst |
| `DEMO_GATE` | Worker and client bundle | Stops casual traffic |

`scripts/bootstrap.sh` creates the Kafka key and the Schema Registry key for one service account. That service account is the environment's admin. The Worker's keys can therefore write to the environment. The only boundary is the environment itself.

Local values are in `.env` and `.dev.vars`. Git ignores both files. `scripts/deploy.sh` sets the deployed values with `wrangler secret put`.

## Constraints

- The scripts work only with AWS `us-east-1`. `scripts/bootstrap.sh` refuses a cluster in a different region.
- The scripts use macOS forms of `sed` and expect Homebrew at `/opt/homebrew`.
- The Flink pool allows 30 CFU. The stack holds 13 CFU, and a rebuild needs one more for seeds.
- `terraform/` is from an earlier account. The current scripts use only `terraform/schemas/`. See `terraform/README.md`.
