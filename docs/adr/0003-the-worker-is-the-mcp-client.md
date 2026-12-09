# 0003: The Worker is the MCP client for the analyst

## Decision

Two agents run in the demo, in two places.

- The risk agent runs in Flink, on a model that Confluent hosts.
- The analyst runs in the Cloudflare Worker. The Worker is an MCP client of the Real-Time Context Engine and calls the Anthropic API directly.

## Reason

A typed question has the shape of a request and a response. Flink has the shape of a stream. A streaming statement is a poor fit for an interactive exchange.

In the Worker, the analyst uses the Real-Time Context Engine through MCP, which is the capability that the demo shows. The Worker can also stream each step to the screen.

## Effects

- The Worker needs an Anthropic API key as a secret. Confluent does not issue this key.
- The Real-Time Context Engine gives three generic tools. The analyst therefore writes its own SQL. A tool with a name such as `get_client_exposure` cannot exist.
- Any other MCP client can use the same endpoint with a Global API key.
