# Flink and CLI traps

This project found these traps on Confluent Cloud in AWS `us-east-1` with `confluent` CLI v4.82.0, in November 2026. Later versions may behave differently. Read this document before you write Flink SQL or use the `confluent` CLI.

## `--sql "$(cat file.sql)"` fails if the file starts with a comment

Severity: high.

If you pass the SQL after a space, the CLI reads a leading `--` comment as a flag. The CLI then prints its usage text and creates nothing. Each statement in `flink/` starts with a comment.

```sh
confluent flink statement create NAME --sql "$(cat f.sql)"    # prints usage, creates nothing
confluent flink statement create NAME --sql="$(cat f.sql)"    # correct
```

The CLI has no `--sql-file` flag.

## `'key.format' = 'raw'` needs a key column with the name `key`

Severity: high.

The error message is clear: "If a key is provided with a 'raw' format it must use 'key' as the column name."

The effect reaches the served table. With a raw key, a Lightning Table query must filter on the column `key`. With `'key.format' = 'avro-registry'`, the key fields are ordinary columns, and the query reads `WHERE client_id = '...'`.

A Lightning Table does not accept a change to the key schema. Decide the key before you enable the table. In this project the key is one field, `client_id STRING`.

An append-only table needs no key.

## A statement name must be unique, and a collision is almost silent

Severity: medium.

A `create` with a name that exists does not report a useful error. If a script hides the output, the create looks like no operation. `confluent flink statement delete` also returned success and deleted nothing until `--force` was present.

After a create, read `statement list` and make sure that the statement is there.

## Table output cuts the status detail

Severity: low.

`statement list` in table output cuts the Status Detail column. Use `-o json` and read `.status_detail` for the full message.

## The Flink shell needs a terminal

Severity: medium.

`confluent flink shell` does not accept input from a pipe. It exits with "failed to initialize console parser". A script or an agent therefore cannot run `EXPLAIN` in the shell.

As an alternative, submit the statement and read `.status_detail` from `-o json`. It reports parse errors and type errors immediately.

## A materialized table's query is not in the statement list

Severity: medium.

`CREATE MATERIALIZED TABLE` reaches `COMPLETED`. That statement is only the DDL. The continuous query that it starts holds one CFU, but `confluent flink statement list` does not show it. `confluent flink materialized-table list` gives no status except `stopped`.

To know that the table works, do these checks.

1. Make sure that the table is in the list and is not stopped.
2. Make sure that its newest `as_of` is recent.
3. Produce a record and make sure that the figure includes it.

For teardown, obey these rules.

- Delete the materialized table as itself: `confluent flink materialized-table delete <name> --database <cluster id> --force`. This also deletes its topic and both Schema Registry subjects.
- Delete the Lightning Table over it first.
- Delete the materialized table before you delete topics. If you delete only the topic, the next `CREATE` collides with a table that has no topic.
- The pool releases the query's CFU about a minute after the delete.

These parts of the DDL worked as written.

- An explicit `NOT NULL` schema over `SUM(...)` and the division.
- `DISTRIBUTED BY (client_id) INTO 2 BUCKETS`.
- A `GROUP BY` on `(client_id, limit_usd)` with a primary key of `client_id`.

## `TO_TIMESTAMP` needs a space between date and time

Severity: medium.

`TO_TIMESTAMP` reads `YYYY-MM-DD HH:MM:SS`. A cast of an ISO-8601 string with a `T` fails. `worker/produce.ts` therefore writes timestamps with a space.

## `CURRENT_TIMESTAMP` is not permitted in a query that produces updates

Severity: medium.

Flink rejects `CURRENT_TIMESTAMP` as non-deterministic in such a query. `client_exposure` takes `as_of` from `MAX(event_time)`.

## `LAG` over event time waited for a watermark

Severity: medium.

A crossing filter with `LAG` over event time produced no rows for fifteen minutes, because the watermark did not move. The current design compares two stored columns on the changelog and needs no order. See `docs/adr/0006-escalations-from-a-streaming-agent.md`.

## A Lightning Table over an empty topic rejects queries

Severity: medium.

A Lightning Table over a topic with no records reports `ACTIVE` and returns `DP_TABLE_NOT_AVAILABLE`. Produce one record first. `scripts/regenerate.sh` does this for `positions_dlq` and `client_escalations`.

## The query API returns uppercase column names and string values

Severity: medium.

Column names come back in uppercase. Each value is a string, and numbers use scientific notation, for example `3.6430064E8`. `src/data/query.ts` converts both.

## The Kafka REST produce API returns 200 for a refused record

Severity: medium.

The v3 produce API can return HTTP 200 and put an `error_code` in the body. Read the body. `worker/produce.ts` does this.

## The CLI spells a field `currrent_cfu`

Severity: low.

`confluent flink compute-pool describe -o json` returns the field `currrent_cfu`, with three letters `r`. `scripts/regenerate.sh` accepts both spellings.
