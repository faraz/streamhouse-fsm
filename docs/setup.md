# Setup

This procedure connects the demo to a Confluent Cloud environment. All records are synthetic, and the scripts create them. You move no data.

## Before you start

The environment must have these items.

- One Kafka cluster in AWS `us-east-1`.
- A Schema Registry.
- One service account with the `EnvironmentAdmin` role on the environment.
- A Global API key for that service account. The scripts do not create this key.

You also need these items.

- macOS with Homebrew.
- The `confluent` CLI, `jq`, `openssl`, `python3`, `curl` and Node.js.
- An Anthropic API key, for the analyst.
- A Cloudflare account, if you deploy the Worker.

## What the scripts create

| Item | Script |
|---|---|
| A Flink compute pool, `streamhouse-cm-pool`, with a maximum of 30 CFU | `scripts/bootstrap.sh` |
| A Kafka API key and a Schema Registry API key for the service account | `scripts/bootstrap.sh` |
| `.env` values and `.dev.vars` | `scripts/bootstrap.sh` |
| Topics, schemas, Flink statements, materialized tables and Lightning Tables | `scripts/regenerate.sh` |
| Two Datagen connectors and the risk agent | `scripts/regenerate.sh` |
| The deployed Worker and its secrets | `scripts/deploy.sh` |

`scripts/bootstrap.sh` creates no environment, cluster, service account or role binding.

## Procedure

1. Install the packages.

   ```sh
   npm install
   ```

2. Log in to the organization that owns the environment.

   ```sh
   confluent login
   ```

3. Copy `.env.example` to `.env`.

4. Set these values in `.env`.

   - `DEMO_ENVIRONMENT_ID`
   - `CONFLUENT_GLOBAL_KEY`
   - `CONFLUENT_GLOBAL_SECRET`
   - `ANTHROPIC_API_KEY`

5. Read what the setup script will change. This command changes nothing.

   ```sh
   scripts/bootstrap.sh --check
   ```

6. Make sure that the output names the correct organization, environment and cluster.

7. Run the setup script. Type `yes` when it asks.

   ```sh
   scripts/bootstrap.sh
   ```

8. Build the stack. This takes six minutes or more.

   ```sh
   scripts/regenerate.sh
   ```

9. Check the stack. This takes about three minutes.

   ```sh
   scripts/verify.sh
   ```

10. Start the local Worker.

    ```sh
    npm run build && npx wrangler dev --port 8787 --local
    ```

11. Open `http://127.0.0.1:8787/` and make sure that client 4417 shows a figure.

## Deploy

1. Log in to Cloudflare. This opens a browser.

   ```sh
   npx wrangler login
   ```

2. If your login reaches more than one Cloudflare account, set `CLOUDFLARE_ACCOUNT_ID` in `.env`.

3. Run the deploy script. It builds the screen, deploys the Worker and sets each secret.

   ```sh
   scripts/deploy.sh
   ```

## What a new account must prove

These conditions are different for each account or region. A rebuild stops at the condition that fails.

- **The query endpoint returns 200.** `scripts/verify.sh` fails at "Queryability" if the account cannot query Lightning Tables through the API.
- **Confluent hosts the model.** `sql/platform/30-create-risk-model.sql` names `anthropic.claude-opus-4-8`. `scripts/regenerate.sh` fails at `risk-model` if `SHOW MODELS` does not list that model. The screen then escalates with the threshold check and says so.
- **The Flink quota is sufficient.** The pool asks for 30 CFU, and a rebuild needs 14.

## Safety

`scripts/clear.sh` deletes only the items that the demo owns, on the cluster that `.env` names.

- The connectors that `connectors/` names.
- The Flink statements in `sql/statements.tsv`.
- The Lightning Tables, materialized tables and topics in `sql/objects.tsv`.
- The risk agent, its model and the MCP connection.

It does not change an object of a different demo on the same cluster. It deletes all the data of this demo.

Each script names the environment on each command. Keep that property when you change a script.
