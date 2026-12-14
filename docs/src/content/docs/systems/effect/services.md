---
title: Services
description: Give the CLI, agent tools and views one interface, then swap fixture data for a real backend with a layer.
search:
  keywords:
    - Context.Service
    - Layer.sync
    - Items.fixture
    - ManagedRuntime
    - runPromiseExit
    - Effect.fn
    - tagged errors
---

An [Effect](/systems/effect) service defines what the system can do. A layer supplies the implementation, so you can switch every caller from in-memory data to the system's SDK without changing the calls.

## The Items service [#the-demos-items]

The CLI, TUI and web-based [demo targets](/templates) use `Items` from `@timmo001/groundwork-demo` to list items, apply an update or restart. Here's the interface with the fixture body omitted:

```ts
export class Items extends Context.Service<
  Items,
  {
    readonly list: () => Effect.Effect<readonly Item[], ItemsError>;
    readonly apply: (id: string) => Effect.Effect<Item, ItemsError>;
    readonly restart: () => Effect.Effect<void, ItemsError>;
  }
>()("groundwork-demo/Items") {
  static readonly fixture = Layer.sync(Items, () => /* in-memory items */);
}
```

Each build of [`Items.fixture`](https://github.com/timmo001/groundwork/blob/main/packages/demo/src/index.ts) starts with a fresh set of items. Apply an update in the [web demo](/templates/app), then reload to see the original items again.

## Run the service from a command or view [#running-it-from-a-target]

| Target | How it runs the service |
| --- | --- |
| [CLI and MCP](/systems/effect/cli-and-agents) | Provide the layer once at the root. Commands and tool handlers get the service with `yield* Items`. |
| [TUI](/platforms/terminal) | Build a `ManagedRuntime` from the layer and return promises to the views. |
| Web | Keep a `ManagedRuntime` in the element. Use `runPromiseExit` to turn failures into messages. |
| [Omarchy panel](/platforms/desktop/panels) | The QML demo uses its own copy of the same fixture items. |

For example, the web element can read the list and inspect the result:

```ts
const runtime = ManagedRuntime.make(Items.fixture);
const exit = await runtime.runPromiseExit(
  Effect.flatMap(Items, (items) => items.list()),
);
```

## Guidelines

- Name the system's service for what it controls. Expose only the operations people and agents use.
- Name methods with `Effect.fn("Service.method")` so you can find them in traces.
- Return a tagged error with a readable message for an expected failure instead of throwing `Error`.
- Keep fixtures beside the service so tests, demos and docs share them.
- Use [built-in services](/systems/effect/platform) such as `ChildProcess`, `HttpClient` or `Socket` before wrapping Node APIs yourself.

The [`effect-service-design`](https://github.com/dmmulroy/skills/tree/main/effect-service-design) skill goes deeper on shaping a service and its layers. Where a system doesn't use Effect, [`effect-principles`](https://github.com/timmo001/skills/tree/main/effect-principles) keeps the same boundaries in plain code.
