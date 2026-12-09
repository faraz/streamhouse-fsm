# Context: the deck, the story and the demo

This document says where each related item is and how the items relate.

## The links

- **The deck**
  - [Streamhouse for sellers](https://talks.fia5005.workers.dev/s/streamhouse-sellers?play=1&p=1): the 30-minute talk, 17 pages.
  - The **Slides** button on the first view of the demo opens the same address.
  - Recording and transcript of the talk: link not yet added.
- **The demo**
  - [The deployed demo](https://streamhouse-capital-markets.fia5005.workers.dev/): the screen, on the live stack.
  - [This repository](https://github.com/faraz/streamhouse-fsm): the code and the documents.
  - [The first repository](https://github.com/faraz/streamhouse-capital-markets): the full history before this one.
- **Confluent sources**
  - [confluentinc/quickstart-streamhouse](https://github.com/confluentinc/quickstart-streamhouse): Confluent's reference labs. They have no financial services example.
  - The Confluent Cloud console: each name on the live screen opens its own console page. You need a login for the environment.
- **Related work, not in this repository**
  - The banking demo and its deck: link not yet added.
  - The payments demo: link not yet added.
  - The skills that generate a deck and a demo of this type: link not yet added.

## The story

The deck asks one question: what is this client's exposure right now, across everything?

A brokerage holds the parts of the answer in six systems. Each system has a different shape and a different age. The desk assembles the answer by hand or with batch pipelines. The answer is only as fresh as its oldest part, and it does not state its age.

A stale answer costs money in two directions.

- **The breach.** The copy reads low. A client crosses its limit, and the desk learns that the next morning.
- **The false block.** The copy reads high. The desk refuses a trade that was within the limit.

The deck then shows the Streamhouse architecture in five pillars: Connect, Stream, Process, Govern and Query. Each source becomes records in a topic. Flink changes the records into one governed record and keeps the figure current. Lightning Tables serve the figure to people and to agents, and each answer states its age.

The deck also states a boundary. The architecture is not for a matching engine, a pre-trade risk gate or any synchronous order path. Those paths have budgets of microseconds.

## How the demo relates to the deck

The demo is the middle act of the deck. The deck makes the argument, and the demo shows the argument on a live Confluent Cloud stack.

| In the deck | In the demo |
|---|---|
| The question | The first step of the tour, and the first question to the analyst |
| Six sources of six ages | The six shaped sources and their ages on the screen |
| The breach | Client 4417 in Before mode |
| The false block | Client 7405 in Before mode |
| The five pillars | The same five names on the screen, in `src/ui/pillars.ts` |
| A wrong record that the platform rejects | The fat finger and the Flink guard |
| An agent that asks constantly | The risk agent |
| A person who asks in plain language | The analyst |
| The eight clients in the worked example | The eight story clients, with the same limits and figures |

The deck and the demo must agree on the figures. The deck starts client 4417 at 81% of a $450 million limit. Press **Reset** before a session, so the demo starts at the same figure.

## How the architecture works

The short form is below. `docs/architecture.md` has the full description.

1. Producers write synthetic records to eight raw topics.
2. Flink normalizers change each raw record into one shape and write it to `positions`.
3. The Flink guard sends a record with a wrong quantity to `positions_dlq`.
4. A materialized table, `client_exposure`, keeps one current figure for each client.
5. A filter finds each crossing of 85%, and the risk agent writes a note about it.
6. Lightning Tables serve four topics to SQL and to MCP.
7. A Cloudflare Worker queries the tables, runs the analyst and gives the results to the screen.
