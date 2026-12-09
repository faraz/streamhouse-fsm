# Coding standards

Apply these standards when you review a change. `npm run check` finds what a tool can find. These standards cover the rest.

## Check the result of each command that changes the account

In `scripts/`, some calls change the account: create, delete, produce and enable. Read the result of each such call. Use its exit status, or list the resource after the call.

A script can hide the output of a call. A failure must still stop the script or print a message.

Reason: hidden creates and deletes concealed name collisions and failed teardowns.

## Test readiness with a real operation

A thing is ready when it does its work.

- A Lightning Table is ready when a query returns.
- A statement is ready when it reaches `RUNNING` or `COMPLETED`.
- A topic is ready when a produce succeeds.

A status field is not sufficient. Use the real operation, and try it again a limited number of times.

Reason: tables reported `ACTIVE` and rejected queries. Statements stayed `PENDING` on a full pool.

## Name the environment on each command

Each `confluent` command in a script names the environment. It also names the cluster where the command accepts one. Do not rely on the context that the CLI last used.

Reason: the organization can hold other teams' environments, and the login can change all of them.

## Use the `DEMO_` prefix for identifiers in `.env`

The Terraform provider reads names such as `CONFLUENT_ENVIRONMENT_ID` and `KAFKA_API_KEY` from the environment. `scripts/check.sh` rejects these names in `.env`.

## Say which part wrote a value

Each snapshot names its origin. Each escalation names its author. A fallback changes the label. It never shows one writer's output as another's.
