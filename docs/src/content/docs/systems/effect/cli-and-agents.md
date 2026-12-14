---
title: CLI and agents
description: Implement a status command and an MCP tool that call the same Effect service, and list operations for Code Mode.
search:
  keywords:
    - effect/cli
    - effect/ai
    - Command.make
    - Prompt.MultiSelect
    - Tool.make
    - Tool.Readonly
    - failureMode
    - agent tools --json
    - --allow-power
---

Build the command tree with `effect/cli` and call the same [service](/systems/effect/services) from MCP handlers. The [`cli-tool` template](https://github.com/timmo001/groundwork/tree/main/templates/cli-tool) shows how to connect each operation to the [agent tools](/systems/agents) and follow the [Behavior](/systems/behavior) rules.

## Commands

The `status` command gets the `Items` service and calls `list()` once. People get one line per item. Scripts and agents get the same items as JSON with `--json`.

```ts
const status = Command.make(
  "status",
  { json },
  Effect.fn("status")(function* ({ json }) {
    const items = yield* (yield* Items).list();

    if (json) return yield* Console.log(JSON.stringify({ items }, null, 2));

    for (const item of items) yield* Console.log(formatItem(item));
  }),
).pipe(Command.withDescription("List every item and whether it has something to apply"));
```

Define typed flags such as `json` and `yes` once with descriptions and defaults, then reuse them across commands. The tree supplies help and completions.

For interactive choices, use `Prompt.MultiSelect` with sensible defaults checked. The template's `apply` picker runs only when both input and output are terminals. Naming items, `--yes` or `--json` skips it.

## Code Mode

List each operation's name, description and [access class](/systems/behavior/clis-and-agents#agents) in `operations`. `cli-tool agent tools --json` reads that list to build the Code Mode manifest, including the command to run and whether it accepts `--json`.

## MCP

Define each tool with `effect/ai`. Use [schemas](/systems/effect/schema) for parameters and results, and annotations to tell the client what the tool does. For example, `status` only reads data:

```ts
const Status = Tool.make("status", {
  description: "List every item and whether it has something to apply",
  success: Schema.Struct({ items: Schema.Array(Item) }),
  failure: ItemsError,
  failureMode: "return",
}).annotate(Tool.Readonly, true);
```

`failureMode: "return"` gives the agent an `ItemsError` as the tool's result if the operation fails. The `status` handler calls the same `list()` method as the command and returns `{ items }`.

Register the tools in a `Toolkit`. The template serves `status` and `apply` over stdio by default. It marks `restart` as destructive and includes this power operation only with `mcp --allow-power`.

## Commands in Groundwork [#where-it-runs-here]

| Tool | Commands |
| --- | --- |
| `cli-tool` | `status`, `apply`, `restart`, `agent tools` and `mcp` in the [CLI demo](/templates/app) |
| `conventions` | `check`, `gen` and `labels` for [conventions](/workflow/conventions), plus `setup` to check [repository setup](/setup) |
| `sync` | [Sync](/workflow/sync) copies registry items into apps. |
