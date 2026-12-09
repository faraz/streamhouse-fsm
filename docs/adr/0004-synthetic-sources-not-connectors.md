# 0004: All sources are synthetic

## Decision

The demo generates all records. Nothing connects to a system of record, and no change data capture connector runs.

## Reason

Managed change data capture connectors for Oracle and Postgres have no public price. Confluent's own Streamhouse quickstart also has no such connector.

The fully managed Datagen source connector writes the live trade feed. Connect is therefore a real, running part of the stack in the console.

The six shaped sources each have a different schema. Normalization stays visible although the data is synthetic.

## Effects

- The screen names the position source by its topic. It does not claim a change data capture connector.
- Screen text can say "change data capture" for the architecture that the talk teaches. It must not claim a product feature that does not run.
- A custom Datagen schema goes in `schema.string`. It has a limit of 10,000 characters.
