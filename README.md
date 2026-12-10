# Streamhouse exposure desk

A live Confluent Cloud demo for capital markets. It answers one question: what is this client's exposure right now, across everything?

The demo shows three things.

1. Flink changes records of different shapes into one governed record.
2. Flink keeps a current exposure figure for each client in a book of up to 8,000 clients.
3. Two agents use that figure. The analyst answers typed questions through MCP. The risk agent writes a note when a client crosses 85% of its limit.

All data is synthetic. The demo names no real client, venue or custodian.

> [!IMPORTANT]
> **Start here.** This demo is the middle act of a seller deck. Read the deck first, then the story, then the architecture.
>
> - **The deck**
>   - [Streamhouse for sellers](https://talks.fia5005.workers.dev/s/streamhouse-sellers?play=1&p=1): the talk that this demo supports
> - **The demo**
>   - [The deployed demo](https://streamhouse-capital-markets.fia5005.workers.dev/): the screen on the live stack
>   - [How to present it](docs/presenter-guide.md): the eleven steps and what to say
> - **The story**
>   - [The story, and how the demo relates to the deck](docs/context.md)
>   - [Glossary](GLOSSARY.md)
> - **The architecture**
>   - [The demo from start to finish](#the-demo-from-start-to-finish)
>   - [How the architecture works](docs/architecture.md)
>   - [The Flink statements and the workshop groups](sql/README.md)
>   - [Decision records](docs/adr/README.md)
> - **Shared use**
>   - [Multi-tenancy and open access](docs/multi-tenancy.md): what collides when two people present
> - **Contribute**
>   - [Contributing](CONTRIBUTING.md)
>   - [Setup](docs/setup.md) and [operations](docs/operations.md)
> - **Outside this repository**
>   - [confluentinc/quickstart-streamhouse](https://github.com/confluentinc/quickstart-streamhouse): Confluent's reference labs

## The demo from start to finish

The demo tells one story in eleven steps. The story has two halves. The first half shows the problem, and the second half shows the Streamhouse architecture as it solves the problem on a live stack.

### The story

A brokerage gives each client a limit. Exposure is what the client owes or could owe, and the desk must keep it below the limit.

Six systems each hold a part of the exposure figure. Each part has a different shape and a different age. An answer that the desk assembles from these parts is only as fresh as its oldest part, and it does not state its age.

The story follows two clients.

- **Client 4417, the breach.** Last night's copy reads 68% of the limit. The true figure is 81%. The desk allows a trade, and the client closes the day at 103%.
- **Client 7405, the false block.** The same copy reads 98%. The true figure is 77%. The desk refuses a trade that was within the limit.

### What each step shows, and how

| Steps | What you see | What it shows | How the demo does it |
|---|---|---|---|
| 1 to 3 | Before mode: six sources with six ages, then the two clients with a wrong figure | A stale answer costs money in two directions, and nobody can see that it is stale | A script changes the live snapshot to last night's figures. Nothing in this half is a live figure. |
| 4 and 5 | Streamhouse mode: one record from each source, the Flink SQL that changed it and the governed record | Connect, Stream and Process: records of six shapes become one governed record | Producers write to eight raw topics. A Flink normalizer for each topic writes one shape to `positions`. The screen shows the SQL files themselves. |
| 6 | A trade of 2,400,000 lots goes to a dead letter topic, and the figure does not move | Govern: the platform stops a record that is well formed and wrong | A Flink guard compares the quantity to the desk bound of 50,000 lots and writes the record to `positions_dlq` |
| 7 and 8 | A typed question, the tool calls and an answer that states its age | Query: a person asks in plain language, and nobody built that answer in advance | The analyst is a Claude model in the Worker. It finds the Lightning Tables through MCP, reads their columns and writes the SQL. |
| 9 | A fill of $27.07 million moves client 4417 from 81% to 87.4% in a minute or less | Process: Flink keeps the figure current, exactly once | The materialized table `client_exposure` adds each record to a running total. A Lightning Table serves the row to the screen. |
| 10 | A note for the risk officer that nobody asked for | An agent that works on each change, not on each question | Flink writes one row when a client crosses 85%. A Flink Streaming Agent reads that row and writes the note. |
| 11 | All panels, for free questions | Each name on the screen is a real object | Each name opens its page in the Confluent Cloud console |

`docs/presenter-guide.md` gives the words for each step. `docs/context.md` relates each step to the deck.

### The path of the data

```mermaid
flowchart LR
  P["Producers: Datagen, the Worker"] --> R["Raw topics (8)"]
  R --> F["Flink: normalize, guard, sum"]
  F --> L["Lightning Tables (4)"]
  L --> W["Cloudflare Worker"]
  L -. "MCP" .-> A["The analyst"]
  F --> G["The risk agent"]
  W --> S["Screen"]
  A --> S
```

1. Two Datagen connectors and the Worker write synthetic records to eight raw topics.
2. Eight Flink normalizers change each record into one shape and write it to `positions`. Two Flink guards write a record above the desk bound to `positions_dlq`.
3. The materialized table `client_exposure` keeps one current row for each client.
4. The materialized table `exposure_crossings` gets one row when a client crosses 85% of its limit. The risk agent writes a note for that row to `client_escalations`.
5. Four Lightning Tables serve `client_exposure`, `positions`, `positions_dlq` and `client_escalations`.
6. The Worker reads the Lightning Tables through the SQL endpoint and sends one snapshot to the screen at intervals of 2 seconds.
7. The analyst reads the same Lightning Tables through the Real-Time Context Engine MCP server.

### The path of one fill

The fill in step 9 is the centre of the demo. This is what happens after the presenter sends it.

```mermaid
sequenceDiagram
  participant S as Screen
  participant W as Worker
  participant K as raw_events
  participant F as Flink
  participant L as Lightning Tables
  participant G as Risk agent
  S->>W: Send a fill
  W->>K: One record, 5,000 lots for client 4417
  K->>F: client_exposure adds it to the total
  Note over F: The commit, in a minute or less
  F->>L: Client 4417 is at 87.4%
  L->>S: The next snapshot shows the new figure
  F->>G: One row in exposure_crossings
  G->>L: A note in client_escalations
  L->>S: The note appears, 30 to 90 seconds after the fill
```

Flink commits about once each minute, because each record must count exactly one time. A figure can therefore be up to a minute old, and the screen states the age of each figure.

The presenter has three controls. **Send a fat finger** and **Send a fill** each write one record to `raw_events`. **Reset** writes records that offset each earlier fill, so the book goes back to its opening figures. Reset does not delete a topic.

### The two agents

| | The analyst | The risk agent |
|---|---|---|
| It starts when | A person asks a question | A client crosses 85% of its limit |
| It runs in | The Worker | Flink, as a Flink Streaming Agent |
| It reads | The Lightning Tables, through MCP | One crossing row |
| It writes | An answer on the screen | A note in `client_escalations` |

Neither agent can change an order.

`docs/architecture.md` describes each stage in full.

## Repository map

| Path | Contents |
|---|---|
| `story/` | The clients and the numbers of the story, in one file |
| `sql/` | Flink SQL statements in three groups: `platform/`, `prebuilt/` and `labs/` |
| `src/` | The screen: a React application |
| `worker/` | The Cloudflare Worker: API routes, the analyst, the MCP client |
| `connectors/` | The two Datagen connector configurations |
| `scripts/` | Setup, rebuild, check, clear and deploy scripts |
| `terraform/schemas/` | Avro schemas for the raw topics |
| `docs/` | Architecture, setup, operations and decision records |

Three files hold the names and the numbers that the rest of the repository reads.

- `story/brokerage.json` holds the clients, the limits, the fill and the escalation line.
- `sql/statements.tsv` lists each Flink statement, its group and its file.
- `sql/objects.tsv` lists each topic and table that the demo owns.

`npm run check` fails if the code or the SQL does not agree with these files.

## Start

You need macOS, Node.js, the `confluent` CLI, `jq`, `openssl`, `python3` and `curl`.

To see the screen with no account:

```sh
npm install
npm run dev
```

Then open `http://localhost:5173/?source=simulator`.

To run the tests:

```sh
npm run check
```

To connect a Confluent Cloud environment, follow `docs/setup.md`.

## Documents

| Document | Read it when |
|---|---|
| `docs/context.md` | You want the story, the deck and all related links |
| `docs/presenter-guide.md` | You present the demo |
| `docs/architecture.md` | You want to know how the demo works |
| `docs/multi-tenancy.md` | More than one person presents, or you open the demo to more people |
| `CONTRIBUTING.md` | You change the demo |
| `docs/setup.md` | You connect the demo to a Confluent Cloud environment |
| `docs/operations.md` | You run, check, reset, rebuild or clear the stack |
| `sql/README.md` | You want to know which Flink statements a workshop attendee writes |
| `docs/flink-dialect-traps.md` | You write Flink SQL or use the `confluent` CLI |
| `docs/adr/` | You want the reason for a design decision |
| `GLOSSARY.md` | A term is new to you |
| `CODING_STANDARDS.md` | You review a change |
| `AGENTS.md` | You are a coding agent, or you configure one |
