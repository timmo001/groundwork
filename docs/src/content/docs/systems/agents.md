---
title: Agents
description: Choose between MCP, Code Mode and WebMCP, and let an agent change a page's theme.
search:
  keywords:
    - Model Context Protocol
    - Code Mode
    - WebMCP
    - document.modelContext
    - registerThemeTools
    - get-theme
    - list-themes
    - set-theme
    - onRefused
---

Put data and actions in the app's [MCP server](/systems/effect/cli-and-agents#mcp). Use Code Mode to combine calls and [WebMCP](https://github.com/webmachinelearning/webmcp) to change what the user sees on the open page.

| Layer | Runs | Good for | Example |
| --- | --- | --- | --- |
| MCP server | The app's backend or a local process | Reading and changing data with no page open | Triage's `list_issues` and `set_issue_status` |
| Code Mode | The agent's own sandbox, calling MCP tools | Composing many calls into one script | A script that triages ten issues at once |
| WebMCP | The open page, with the user watching | Acting through the UI the user sees, with its state and sign-in | "Show me only regressed issues", "use my Omarchy theme here" |

## What belongs on the page [#the-rule]

Give the agent one tool to filter issues rather than a tool for each field and button. This keeps the tool list small and leaves data operations on the server. Set [access for each operation](/systems/behavior/clis-and-agents#agents) there.

## Theme tools

If you use [`pageTheme`](/design/themes/using#on-a-page), it registers the tools for you when the browser supports WebMCP. It saves the agent's choice just as it saves the visitor's.

| Tool | What the agent gets |
| --- | --- |
| `get-theme` | The user's saved theme document, if any, and any roles below their [contrast targets](/design/themes/contrast) |
| `list-themes` | IDs and names of the [built-in themes](/design/themes) or the themes the app supplies |
| `set-theme` | Confirmation and any contrast misses to report after the app applies and saves a theme by ID, a JSON document or an [Omarchy `colors.toml`](/design/themes/your-own#following-omarchy) |

If your app manages themes itself, call `registerThemeTools` from `@timmo001/groundwork-tokens/webmcp` with the store and apply function your [theme picker](/components/theme-picker) uses. Here `style` is the page's style element.

```ts
import { localThemeStore } from "@timmo001/groundwork-tokens/runtime";
import { registerThemeTools } from "@timmo001/groundwork-tokens/webmcp";

registerThemeTools({
  store: localThemeStore("my-app:theme"),
  apply: ({ runtime }) => {
    style.textContent = runtime.css;
    document.documentElement.dataset.gwTheme = runtime.theme.id;
  },
});
```

Without `document.modelContext`, registration does nothing. A browser can also refuse individual tools, for example when `Permissions-Policy: tools=()` disables WebMCP. The page still works. Pass `onRefused` to get the tool name, the reason (such as `NotAllowedError`) and the browser's message.

To try it in Chrome, turn on `chrome://flags/#enable-webmcp-testing` and open the [theme editor](/design/themes/your-own#try-it). An agent can design or import a theme while you watch.

## Examples by app [#in-the-apps]

Each app adds its own tools in its repository when it adopts Groundwork.

| App | WebMCP tools | Stays in MCP |
| --- | --- | --- |
| System Bridge | The theme tools, `show-module`, `filter-processes` | Media, windows, audio and displays |
| Triage | The theme tools, `filter-issues`, `open-issue` | Resolving, muting and merging, which ask the user first |
| [timmo.dev](https://timmo.dev) | `filter-projects` | Nothing; it has no server of its own |

## References

- [WebMCP explainer and spec](https://github.com/webmachinelearning/webmcp)
- [Chrome's WebMCP best practices](https://developer.chrome.com/docs/ai/webmcp/best-practices)
- [Model Context Protocol](https://modelcontextprotocol.io)
