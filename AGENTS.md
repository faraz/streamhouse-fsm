# Streamhouse exposure desk

A live Confluent Cloud demo for capital markets. Flink normalizes synthetic position records and keeps an exposure figure for each client. Two agents use that figure.

## Read first

1. `README.md` for the demo from start to finish and the repository map.
2. `docs/architecture.md` for the data path.
3. `sql/README.md` for the Flink statements and their three groups.
4. `GLOSSARY.md` for the terms. Use these terms in code, comments and screen text.

## Commands

| Task | Command |
|---|---|
| Type check, tests and script checks | `npm run check` |
| Screen with no account | `npm run dev`, then open `/?source=simulator` |
| Local Worker with the live stack | `npm run build && npx wrangler dev --port 8787 --local` |
| Is the stack up | `scripts/verify.sh --quick` |
| Full check with a produced record | `scripts/verify.sh` |
| Say what setup will change | `scripts/bootstrap.sh --check` |
| Rebuild the stack | `scripts/regenerate.sh` |
| Delete the stack's data | `scripts/clear.sh` |
| Deploy the Worker | `scripts/deploy.sh` |

## Rules for the Confluent account

- Read `docs/flink-dialect-traps.md` before you write Flink SQL or use the `confluent` CLI.
- Change only the environment that `DEMO_ENVIRONMENT_ID` names.
- Name the environment on each `confluent` command. Name the cluster where the command accepts one.
- Do not run `scripts/clear.sh` or `scripts/regenerate.sh` unless a person tells you to. `scripts/clear.sh` deletes each topic and table that the demo owns.
- To start a run again, use Reset on the screen. Rebuild only a stack that does not work.
- Do not commit `.env`, `.dev.vars` or a key.

## Rules for timing

- A presenter event reaches `client_exposure` after one Flink commit. Allow up to 60 seconds.
- A feed record reaches `client_exposure` after two commits. Allow about 90 seconds.
- Do not report a delay of this size as a fault.

## Rules for changes

- If you add a kind of presenter event, add it to the exclusion list in `sql/labs/20-materialize-client-exposure.sql`.
- If you add a Flink statement, add its row to `sql/statements.tsv`. If you add a topic or a table, add its row to `sql/objects.tsv`.
- Do not write a story client, a limit, the fill or the escalation line as a number in code. Read it from `src/story.ts`. The source is `story/brokerage.json`.
- The SQL repeats the story's numbers as text. If you change one, change the other. `npm run check` finds a difference.
- If you change `ExposureSource`, change the simulator and the live source together. The contract tests must pass for both.
- After a change to the screen, look at the result in a browser. Tests do not find layout faults.
- Do not edit the logic of the components in `src/reactbits/`.
- If you change a tour step, change `docs/presenter-guide.md` to agree.
- Apply `CODING_STANDARDS.md` when you review a change.

## Rules for screen text

- Show the age of each figure.
- Name the author of each escalation and the origin of each snapshot.
- Write "Flink guard". Do not write "quality rule". The environment does not have that product feature.
- Do not name a real client, venue or custodian.
- Do not use an em dash.

## Rules for shell commands

- zsh passes `$FLAGS` as one argument. Write each flag, or use an array with `"${FLAGS[@]}"`.
- Use `--sql="$(cat file.sql)"` with the equals sign. The form with a space fails if the file starts with a comment.

## Rules for documents

Documents in this repository follow ASD-STE100 Simplified Technical English.

- Write in the active voice.
- Write one instruction in each sentence.
- Use 20 words or fewer in an instruction. Use 25 words or fewer in a description.
- Use the simple present, simple past or simple future tense.
- Do not use a semicolon.
- Use one word for one thing. Do not change the word.
- Use a numbered list for a sequence of three or more steps.
- Keep a hedge such as "may" if the source has one.

The full rules and the linter `ste-lint.py` are at <https://github.com/danyuchn/asd-ste100-skill>. Run the linter on each document that you change.
