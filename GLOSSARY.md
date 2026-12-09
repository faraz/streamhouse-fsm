# Glossary

Use these terms in code, comments, documents and screen text. Each entry gives one meaning.

## The story

**The question**: What is this client's exposure right now, across everything?

**Exposure**: The sum of the notional value of a client's positions, in US dollars.

**Limit**: The maximum exposure that the desk permits for a client.

**Limit utilisation**: Exposure as a percentage of the limit. The column is `limit_util_pct`.

**The breach**: A desk learns too late that a client crossed its limit. Client 4417 tells this story.

**The false block**: A desk refuses a trade because a stale figure is too high. Client 7405 tells this story.

**Age stamp**: The age that an answer states for itself. Each figure on the screen has one.

**The deck**: The Streamhouse seller presentation that this demo supports. The deck names the eight story clients.

**Story clients**: The eight clients with four-digit ids and fixed opening figures. Code comments call them "the deck's eight".

## The two modes

**Before mode**: The screen shows the answer as a desk gets it today, from six sources of six ages. A script supplies the stale values.
Do not use: legacy mode, old world, baseline.

**Streamhouse mode**: The screen shows the answer from one governed record, with an age stamp. All values are live.
Do not use: after, new world, target state.

## What changes the figures

**Narrative event**: A change that the presenter makes on purpose: a fill, a fat finger or a reset. It never occurs without the presenter.
Do not use: trigger, injection, scenario.

**Presenter event**: A record on `raw_events`. It includes the narrative events and the test record from `scripts/verify.sh`.

**Fill**: A trade of 5,000 lots for client 4417, worth $27.07 million. It moves the client from 81% to 87.4%.

**Fat finger**: A record of 2,400,000 lots. Its form is valid and its quantity is wrong.

**Reset**: The records that offset all earlier fills. The book goes back to its opening figures.

**Trade feed**: The two Datagen connectors that write to `raw_trades`.

## Who reads the figure

**The analyst**: The agent that answers a typed question. It reads the served tables through MCP and states the age of its answer. It acts only when a person asks.
Do not use: the risk agent, chatbot, assistant, copilot.

**The risk agent**: The Flink Streaming Agent that writes a note when a client crosses 85% of its limit. It acts with no request. It never changes an order.

**Threshold check**: The Worker's fallback for the risk agent. It escalates from the figure alone.

**Escalation**: A note for the risk officer about one crossing. Each escalation names its author.

**Crossing**: One change that takes a client from below 85% of its limit to 85% or above.

## The parts of the stack

**Raw topic**: A topic that holds one source's records in the shape that the source sent.
Do not use: landing topic, staging topic, bronze.

**Shaped source**: One of the six raw topics that show six different record shapes.

**Normalizer**: A Flink statement that reads one raw topic and writes records of one shape to `positions`.

**Governed record**: A record in `positions`. It has one schema, a time and a source.

**The Flink guard**: A Flink statement that sends a record with a wrong quantity to the dead letter topic.
Do not use: quality rule, validator, filter. "Quality rule" is a product feature that this environment does not have.

**Dead letter topic**: `positions_dlq`. It holds each rejected record and the reason.

**Materialized table**: A Flink table and the continuous query that maintains it, as one object.

**Lightning Table**: A topic that Confluent Cloud serves to SQL queries. The Terraform resource and the CLI call it an RTCE topic.

**Real-Time Context Engine (RTCE)**: The Confluent Cloud service that serves Lightning Tables through SQL and MCP.

**The served tables**: `client_exposure`, `positions`, `positions_dlq` and `client_escalations`. The screen and the analyst read only these tables.
Do not use: serving layer, mart, view.

**Commit**: The moment that Flink completes a transaction under exactly-once. It occurs about once each minute. Served figures change only at a commit.

**CFU**: Confluent Flink unit. Each running statement holds one CFU or more.

**Verification client**: Client 90000. No feed writes to it. `scripts/verify.sh` uses it for an exact test.

## The parts of the screen

**The screen**: The React application in `src/`.

**The Worker**: The Cloudflare Worker in `worker/`.

**The simulator**: A second data source that needs no network. Tests and previews use it. The live screen does not.
Do not use: mock, stub, fixture, offline mode.

**The tour**: The eleven steps that guide a presenter through the screen.

**Beat**: One step of the tour, with one point to make.

**Scripted spine**: The fixed questions that the presenter asks the analyst. The free-text box shows that the analyst is real.

**Console cutaway**: A change from the screen to the Confluent Cloud console, to show that the product does the work.

**Pillar**: One of the five parts of the Streamhouse architecture: Connect, Stream, Process, Govern and Query.
