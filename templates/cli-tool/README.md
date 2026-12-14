# cli-tool template

A starting point for a CLI built to the Groundwork [behavior conventions](https://groundwork.timmo.dev/systems/behavior). It's also the CLI target of Groundwork's [demo app](https://groundwork.timmo.dev/templates/app), running on the demo's shared `Items` service; `mise run demo:cli -- status` runs it from the repository root.

Copy the folder to where the [package layout](https://groundwork.timmo.dev/setup#package-layout) puts the app: the repository root for a single part or an app with its libraries, or `packages/cli/` when the root is only a workspace. Then rename `cli-tool` (to `@timmo001/<repo>-cli` in a workspace), and in `src/operations.ts` replace the re-export of `@timmo001/groundwork-demo` with your own `Items` service, with your system's SDK behind it and a `fixture` layer for your tool's demo. Drop the `@timmo001/groundwork-demo` dependency from `package.json`.

```sh
bun src/cli.ts status
bun src/cli.ts apply --check
bun src/cli.ts apply            # picker on a terminal, everything pending otherwise
bun src/cli.ts apply --json     # for scripts and agents
bun src/cli.ts agent tools --json
bun src/cli.ts mcp              # MCP on stdio, power operations left out
```

What it shows:

- One Effect CLI tree. Every command but `restart` takes `--json`.
- `apply` says "Nothing to apply" and exits 0 when there's nothing to do, ticks every pending item in its picker, skips the picker with `--yes` or without a terminal, prints `[1/2]` progress, lists with `--check` and includes everything with `--force`.
- `restart` is a power operation: it asks on a terminal, needs `--yes` otherwise, and only reaches MCP with `--allow-power`.
- `agent tools --json` prints the Code Mode manifest, and `mcp` serves the same operations over MCP, from one list in `src/operations.ts`.
- `skill-template.md` is the tool-owned skill to adapt. Save it as `skills/<tool>/SKILL.md` in the new repository.
- `skills.sh.json` and `.claude-plugin/marketplace.json` publish that skill on [skills.sh](https://skills.sh) and as a Claude Code marketplace. Move both to the new repository's root and rename `cli-tool`, then add an Agents page to its docs, as [Behavior](https://groundwork.timmo.dev/systems/behavior/clis-and-agents#publishing-the-skill) describes. A docs site built with docs-kit also publishes `skills/` at `/.well-known/agent-skills/`.
