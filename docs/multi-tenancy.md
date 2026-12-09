# Multi-tenancy and open access

The demo has one stack and one book. This document gives the limits that follow, and the options to lift them.

## What is safe now

Many people can read at the same time. These actions do not collide.

- Open the screen and follow the tour without the three narrative events.
- Ask the analyst a question. Each question is a separate request, and the Worker keeps no state.
- Open console pages.

## What collides now

The three narrative events write to the shared book. The tour sends all of them for client 4417.

| Action | Effect on other presenters |
|---|---|
| A fill | Each fill adds 6 points to client 4417. A second presenter's fill starts from 87.4%, not 81%. |
| A second fill above 85% | It causes no crossing, so the risk agent writes no note for that presenter. |
| A fat finger | The reject shows on each screen that follows client 4417, for 3 minutes. |
| Reset | It offsets the fills of all presenters. A different presenter's figure goes back to 81% in the middle of a session. |
| An escalation | Each screen shows the notes of the last 10 minutes, from all presenters. |

Other limits also apply.

- Reset reads the earlier fills from `positions`, and a Lightning Table returns at most 200 rows. After 200 fill and reset records, Reset refuses and the stack needs a rebuild.
- A second stack cannot share the cluster. The scripts use fixed topic names, table names and one statement prefix. `scripts/clear.sh` also deletes all topics on the cluster.
- A rebuild changes the stamp in the console links. The stamp is in the client bundle, so each stack needs its own deploy.

At present the presenters agree on a time. That is the only control.

## Options

### Option 1: one story client for each presenter

Give each session its own copy of client 4417, and limit each narrative event to that client.

The pipeline already keys all state by client id. The changes are small.

- Seed a pool of story clients with the limit and the opening figure of client 4417.
- Let the screen take one client from the pool for a session.
- Send the client id with fill, fat finger and reset. The routes accept a client id now.
- Make Reset offset only the fills of that client.
- Show only that client's escalations and rejects.
- Keep the copies out of the book view of other sessions, so the top of the book stays the same.
- Give Before mode its scripted values for each copy.

Result: many presenters on one stack. All presenters still share the trade feed and the commit interval.

### Option 2: one environment for each team

Run `scripts/bootstrap.sh` and `scripts/regenerate.sh` in a separate environment, and deploy a separate Worker.

Result: full isolation, and each team can use the console. Each stack needs its own compute pool, its own keys and its own deploy. A build takes six minutes or more.

### Option 3: the simulator for practice

Add `?source=simulator` to the address. The screen then uses a model in the browser, and the narrative events do not touch the live stack.

Result: any number of people can practise the tour. The data is not live, so do not use this mode with a customer.

### Recommendation

Do option 1 for shared presentations and option 3 for practice. Use option 2 only for a team that needs its own console access.

## Open access

The deck and the deployed demo have public addresses.

All `/api/` routes require a gate value. That value is in the client bundle, so any person who loads the page has it. The gate stops casual traffic only.

A person with the address can do these things.

- Read the served tables through the snapshot route. All data is synthetic.
- Send a fill, a fat finger or a reset for any client. The fill route accepts any quantity that the caller sends.
- Ask the analyst any question. Each question uses the Worker's Anthropic key.

The Worker limits what a caller can reach.

- The produce routes write only to `raw_events`, and the Flink guard rejects a quantity above 50,000 lots.
- The snapshot route runs fixed queries and escapes the client id.
- The analyst has three tools, and all three only read.

Two weaknesses remain.

- The Worker has no rate limit.
- The Worker's keys belong to the environment's admin. The routes do not expose that power, but a leaked key has it.

### Options for access

1. Put the demo behind single sign-on, for example Cloudflare Access or the host's own identity service.
2. Give the Worker keys with less power: one key that only reads, and one that only produces to `raw_events`.
3. Add a rate limit to `/api/ask` and to the produce routes.
4. Make the Worker reject a fill quantity that is not the standard fill.
5. Keep the public address read-only, and require a login for the narrative events.

Options 1 and 2 close most of the risk. Do them before many people get the address.
