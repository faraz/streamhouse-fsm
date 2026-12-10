# 0006: A Streaming Agent writes escalations, and only on a crossing

## Decision

The risk agent is a Flink Streaming Agent, `risk_agent`. The model runs only when a client crosses 85% of its limit. A crossing is a filter on each change to `client_exposure`. The agent has no tool.

## Reason

The feeds change about 80 figures each minute. A model call for each change is slow and costly, and most changes are not important. Flink watches all changes. The agent runs only on a crossing.

## Options that the project rejected

- **A model call on each update.** The SQL is simple, but the cost and the delay are wrong.
- **One escalation for each client, one time only.** A client that goes below the line and crosses again gets no second escalation.
- **`LAG` over event time.** The streaming query waited for a watermark that did not move for fifteen minutes.
- **An MCP tool for the agent.** The agent read the live figure a moment before the Lightning Table had the commit. Its note then contradicted the crossing row.

## Effects

- `client_exposure` carries the percentage before its latest change and the record that made the change.
- `exposure_crossings` filters the changelog: below 85% before, 85% or above after. It needs no order and no watermark. In one measurement, the crossing row appeared 13 seconds after the fill.
- `exposure_crossings` starts from the current time. A rebuild cannot escalate old data again.
- The agent statement reads uncommitted records, so the path stays short. `client_exposure` stays exactly-once.
- The agent can write a duplicate row. The Worker shows one note for each client and crossing.
- The Worker's threshold check is the fallback. It waits 150 seconds for a note, or acts immediately if it cannot read the agent's table. Each escalation names its author.
- To change the agent, run `DROP AGENT risk_agent` first, then start `sql/labs/36` again. `CREATE AGENT` does not replace an agent that exists.
