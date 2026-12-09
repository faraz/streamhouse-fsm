# Presenter guide

This guide tells you how to present the demo. The demo takes about nine minutes. You do not need a Confluent login to present it.

## What you tell

You tell one story about one question: what is this client's exposure right now, across everything?

- First you show the answer as a desk gets it today. It is confident and it is wrong.
- Then you show the same question on a streamhouse. The answer is current and states its age.

`docs/context.md` gives the story and its relation to the deck.

## Before the session

1. Open the demo in a browser.
2. Make sure that no other person presents at the same time. See `docs/multi-tenancy.md`.
3. Press **Reset**.
4. Wait until client 4417 shows 81%. This takes up to 2 minutes.
5. If you want to open console pages, log in to the Confluent Cloud console in the same browser.

Reset does not clear topics. It produces records that offset all earlier fills.

## Controls

| Key | Effect |
|---|---|
| Space | Go to the next step |
| Arrow keys | Go forward or back |
| A number | Go to that step |
| Escape | Remove the spotlight and stay on the step |

When you go forward to a step, the screen does that step's action. When you go back, it does not do the action again.

## The eleven steps

| Step | The screen does | You say |
|---|---|---|
| 1. The question | Shows Before mode: six systems, six ages | Exposure is what the client owes or could owe. Six systems each hold a part, and each part has a different age. |
| 2. Today's answer | The analyst reads last night's copy | The copy says 68% and no action. The live figure is 81%. The next morning it was 103%, and nobody knew. |
| 3. Wrong both ways | Shows 4417 and 7405 together | The same copy fails in the opposite direction. It reads 98% for a client at 77%, so the desk refuses a good trade. |
| 4. Streamhouse | Changes to Streamhouse mode | Each source is now records in a topic. Flink makes one governed record and keeps each figure current. |
| 5. Six shapes | Shows one real record from each source | Here is what arrived, the Flink SQL that changed it, and the governed record. Step through the six. |
| 6. Fat finger | Sends 2,400,000 lots for 4417 | The desk bound is 50,000 lots. The Flink guard sends the record to a dead letter topic. The figure does not move. |
| 7. Analyst | Asks the exposure question | Nobody built this answer. The analyst finds the table, reads its columns, writes the SQL and states the age. |
| 8. The book | Asks which clients are nearest their limit | A different question, the same Lightning Table, sorted on a stored column. |
| 9. A fill lands | Sends a fill of $27.07 million for 4417 | A fill is an order that executed. Flink adds it at the next commit. |
| 10. Risk agent | Shows the note, then asks what changed | Nobody asked for this. Flink saw the crossing and started the agent. The agent never changes an order. |
| 11. The desk | Shows all panels | Select any client, or ask the analyst a question. |

## The waits

Three steps wait for the stack. Talk during the wait.

- **Step 6, the fat finger.** The reject appears at the next commit, in a minute or less. Say that the guard uses the desk's bound, not the schema. A quantity of 2,400,000 is a valid integer and a wrong trade.
- **Step 7 and step 8, the analyst.** An answer takes about 40 seconds. Read the tool calls aloud as they appear: list the topics, read the schema, write the SQL.
- **Step 9, the fill.** The figure moves to 87.4% at the next commit, 11 to 56 seconds later. Say why: Flink commits about once each minute under exactly-once. A late figure is better than a figure that Flink counts two times.

The risk agent's note appears 30 to 90 seconds after the fill.

## Words to use

- Say the fill in dollars: "a twenty-seven million dollar fill". Do not say the number of lots.
- Say "Flink guard". Do not say "data quality rule". The environment does not have that product feature.
- Say that all data is synthetic if a viewer asks.

## After the tour

**Free questions.** Let a viewer type a question to the analyst. This shows that the answers are not prepared. These questions work well.

- What is the exposure of a client that the viewer selects from the book?
- Which clients just traded, and how old is each answer?
- Which records did the guard reject?

The analyst cannot join tables or compute an aggregate. If the tables cannot answer, it says so.

**Console cutaway.** Each name on the live screen opens its page in the Confluent Cloud console. Show these pages to prove that the product does the work.

1. Materialized tables: `client_exposure` and `exposure_crossings`.
2. Streaming Agents: `risk_agent`.
3. Topics, with the Lightning Tables column.

## Questions that viewers ask

**Is this real?** Yes. Streamhouse mode reads Confluent Cloud live. Each fill is a record in a topic and goes through the Flink statements. Before mode is a script, because the six legacy systems do not exist.

**Why does the figure take up to a minute?** Flink commits a transaction about once each minute under exactly-once. A Lightning Table shows a committed change in less than 100 milliseconds. The wait is a setting for correctness, not a limit of the table.

**Where does the data come from?** Datagen connectors write a live trade feed. The six shaped sources each hold a sample record. No record comes from a real system.

**Does the agent trade?** No. The risk agent writes a note for a person. It has no tool and changes no order.

**Does this replace a pre-trade risk check?** No. The deck states this boundary. A matching engine and a pre-trade gate have budgets of microseconds.

**Can I use my own data?** Not in this demo. `docs/architecture.md` shows where a new source connects: a raw topic and one normalizer.

## If a step fails

- **The figure does not move after two minutes.** Run `scripts/verify.sh --quick`, or ask the owner of the stack.
- **The escalation names "threshold check" as its author.** The risk agent wrote no note in 150 seconds. The screen is honest about this. Say that Flink found the crossing and that a rule wrote this note.
- **Client 4417 does not start at 81%.** A different presenter sent a fill. Press **Reset** and wait.
- **The analyst returns an error.** Ask the question again.
