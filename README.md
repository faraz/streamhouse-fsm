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
>   - [How the architecture works](docs/architecture.md)
>   - [Decision records](docs/adr/README.md)
> - **Shared use**
>   - [Multi-tenancy and open access](docs/multi-tenancy.md): what collides when two people present
> - **Contribute**
>   - [Contributing](CONTRIBUTING.md)
>   - [Setup](docs/setup.md) and [operations](docs/operations.md)
> - **Outside this repository**
>   - [confluentinc/quickstart-streamhouse](https://github.com/confluentinc/quickstart-streamhouse): Confluent's reference labs
>   - [The first repository](https://github.com/faraz/streamhouse-capital-markets): the history before this one

## How it works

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

`docs/architecture.md` describes each stage.

## Repository map

| Path | Contents |
|---|---|
| `src/` | The screen: a React application |
| `worker/` | The Cloudflare Worker: API routes, the analyst, the MCP client |
| `flink/` | Flink SQL statements, in the order of their numbers |
| `connectors/` | The two Datagen connector configurations |
| `scripts/` | Setup, rebuild, check, clear and deploy scripts |
| `terraform/schemas/` | Avro schemas for the raw topics |
| `docs/` | Architecture, setup, operations and decision records |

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
| `docs/flink-dialect-traps.md` | You write Flink SQL or use the `confluent` CLI |
| `docs/adr/` | You want the reason for a design decision |
| `GLOSSARY.md` | A term is new to you |
| `CODING_STANDARDS.md` | You review a change |
| `AGENTS.md` | You are a coding agent, or you configure one |
