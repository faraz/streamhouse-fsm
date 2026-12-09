# Terraform

The current setup does not apply this Terraform configuration. `scripts/bootstrap.sh` does the setup.

## What the scripts use

`scripts/regenerate.sh` and `scripts/verify.sh` read the Avro schemas in `terraform/schemas/`. Do not move that directory unless you change both scripts.

## What the `.tf` files do

The `.tf` files are from an earlier account. They create these items for an environment and a cluster that exist.

- Three service accounts: a manager, a producer and a reader.
- Role bindings and API keys for those accounts.
- A Flink compute pool.

The current scripts were not tested with the output of these files. Some variables in `variables.tf` have no use in `main.tf`.

Service accounts are at the level of the organization. Do not apply this configuration in an organization that you share unless its admin agrees.
