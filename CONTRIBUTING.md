# Contributing

This guide tells you how to change the demo.

## Read first

1. `README.md` for the links and the repository map.
2. `docs/context.md` for the story and its relation to the deck.
3. `docs/architecture.md` for the data path.
4. `GLOSSARY.md` for the terms.

## Prepare

1. Clone the repository.
2. Run `npm install`. This also installs a pre-commit hook that runs the checks.
3. Run `npm run dev` and open `http://localhost:5173/?source=simulator`.

You can change the screen and run the tests with no Confluent account. To use a live stack, follow `docs/setup.md`.

## Make a change

1. Create a branch from `main`.
2. Make the change.
3. Run `npm run check`. It runs the type check, the tests and the script checks.
4. If you changed the screen, look at it in a browser.
5. If you changed a document, follow the rules for documents in `AGENTS.md`.
6. Open a pull request. Say what changed and how you tested it.

A reviewer applies `CODING_STANDARDS.md`.

## Where to make a change

| To do this | Change this |
|---|---|
| Add or change a source | A raw topic in `sql/objects.tsv`, its schema in `terraform/schemas/`, a normalizer in `sql/` and its row in `sql/statements.tsv` |
| Change the exposure figure | `sql/labs/20-materialize-client-exposure.sql`, then the simulator and the contract tests |
| Change the risk agent's prompt | `sql/labs/32-create-risk-agent.sql` |
| Change a client, a limit, the fill or the escalation line | `story/brokerage.json`, then the SQL until `npm run check` passes |
| Move a statement into or out of the workshop | The file's directory in `sql/` and its row in `sql/statements.tsv` |
| Change the analyst's prompt or model | `worker/agent.ts` |
| Add an API route | `worker/index.ts` |
| Change what the screen reads | `ExposureSource` in `src/data/types.ts`, then `live.ts` and `simulator.ts` together |
| Add or change a tour step | `src/ui/Tour.tsx`, then `docs/presenter-guide.md` |
| Change a panel | `src/ui/` |

A change to a Flink statement has no effect until a person rebuilds the stack.

## Rules

- Do not commit `.env`, `.dev.vars` or a key.
- Do not run `scripts/clear.sh` or `scripts/regenerate.sh` on a shared stack unless its owner agrees.
- Use the terms in `GLOSSARY.md`. Add a term there if you introduce one.
- Keep the simulator and the live source in agreement. The contract tests must pass for both.
- Keep the screen honest. Each figure shows its age, and each escalation names its author.
- Keep the demo and the deck in agreement on the story clients and their figures.

## Record a decision

If a change reverses or adds a design decision, add a record in `docs/adr/`. Use the next number and the headings of the other records.

## Ask a question or report a fault

Open an issue in this repository. For a fault, give the step of the tour, what you expected and what the screen showed.
