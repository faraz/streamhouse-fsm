# The Flink SQL

Each file in this directory is one Flink statement. The number in a file name gives its place in the data path. `statements.tsv` gives the order in which `scripts/regenerate.sh` creates the statements.

## The three groups

The statements are in three directories. The directory tells you who creates the statement in a workshop.

| Directory | Who creates it | Contents |
|---|---|---|
| `platform/` | Setup | The tables, the seeds of the opening book, the model that Confluent hosts and the escalations table |
| `prebuilt/` | Setup | Six normalizers and one Flink guard that a workshop does not teach |
| `labs/` | The attendee | The statements that a workshop teaches |

`scripts/regenerate.sh` creates all three groups today. A workshop mode that stops before `labs/` does not exist yet.

## The lab statements

An attendee writes these seven statements, in this order.

| File | Label | What the attendee learns |
|---|---|---|
| `labs/10-normalize-mq-intraday.sql` | `n-mq` | A source that sends a time: rename, cast and derive |
| `labs/12-normalize-venue.sql` | `n-ven` | A source that sends no time: the arrival time is the event time |
| `labs/18-guard-events.sql` | `g-evt` | The Flink guard: a record above the desk bound goes to a dead letter topic |
| `labs/20-materialize-client-exposure.sql` | `mt-exp` | A materialized table that keeps a current figure for each client |
| `labs/33-materialize-exposure-crossings.sql` | `mt-xing` | A filter on a changelog: one row when a client crosses the line |
| `labs/32-create-risk-agent.sql` | `risk-agent` | A Flink Streaming Agent with a prompt |
| `labs/36-run-risk-agent.sql` | `esc` | `AI_RUN_AGENT` on each crossing |

This selection is a first proposal. To move a statement between groups, move the file and change its row in `statements.tsv`. The tests in `src/__tests__/repository.test.ts` fail if the two do not agree.

`labs/20` reads the presenter's events directly from `raw_events`. This makes a fill arrive in one commit, and it makes the statement harder to teach. `docs/architecture.md` gives the reason.

## The two lists

`statements.tsv` has one row for each statement.

| Column | Meaning |
|---|---|
| `label` | The short name. The Flink statement name is `DEMO_STATEMENT_NAME` with `{label}` replaced. The default is `fsm-{label}`. |
| `group` | `platform`, `prebuilt` or `labs` |
| `runs` | `once` for a statement that completes. `continuous` for a statement that runs until you stop it. `table` for a materialized table. |
| `file` | The path of the SQL file in this directory |

`objects.tsv` has one row for each raw topic, table, materialized table and Lightning Table that the demo owns. `scripts/clear.sh` deletes the objects in this list and no others.

If you add a statement or an object, add its row. `npm run check` tells you if a row is missing.

## The numbers of the story

The seeds, the desk bound and the escalation line are numbers of the story. `story/brokerage.json` holds them. The SQL repeats them as text, so that you can read and paste a statement. `npm run check` fails if a statement and the story file do not agree.
