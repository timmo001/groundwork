---
title: Terminal components
description: Choose a header, menu, control, dialog or toast and customize its colors and labels.
search:
  keywords:
    - '@timmo001/groundwork-tui'
    - OpenTUI
    - HeaderBlock
    - MenuList
    - MenuGrid
    - RadioGroup
    - ChoiceDialog
    - ConfirmDialog
    - ReleaseNotesDialog
    - changelog-seen
---

Pass the `Theme` from [`loadTheme`](/platforms/terminal#themes) to each OpenTUI component. Try the menus, controls and dialogs in the [terminal demo](/platforms/terminal#demo) in `templates/tui-menu`.

## Import individual components [#taking-only-some]

Import just the modules you use. A view with a button doesn't need the fuzzy search behind [`MenuList`](#lists):

```ts
import { Button } from "@timmo001/groundwork-tui/button.ts";
import { loadTheme } from "@timmo001/groundwork-tui/theme.ts";
```

## Your own look

Components read their color roles when you create them. Pass a custom theme to every component to restyle the app, or to just one button:

```ts
const warm = { ...theme, accent: "#e8a33d", bgSelected: "#3a2f1f" };

new Button(renderer, { id: "save", theme: warm, label: "Save", variant: "primary", onPress: save });
```

To wrap a component, add it to your own `BoxRenderable` alongside your content. Set its text through its options.

## Header

Use `HeaderBlock` for an ASCII art app name above `formatHeaderBar` when there's room. The bar shows a breadcrumb, a status symbol and details that disappear as the terminal narrows. For a one-row title, use `AppHeader` or `PaneHeader`.

| Status `tone` | Shows |
| --- | --- |
| `ok` | Green ● for Ready or Connected |
| `pending` | Yellow ◌ for Connecting |
| `error` | Red ✗ for Offline |
| `off` | Muted ○ |

## Lists

Use `MenuList` for actions and `StatusList` for labeled values. Each menu row has an icon, a title and a description on two lines. Group rows under headings if needed. Type to filter, then press Enter or click to run a row.

Keep `formatFilterBar` above the list even when the filter is empty so the rows stay in place. Set `pageSize` to enable paging with Page Up, Page Down and the paging rows. Use `pageLabels` to translate those rows:

```ts
new MenuList(renderer, {
  id: "commands",
  theme,
  items,
  pageSize: 8,
  pageLabels: { previous: "Page précédente", next: "Page suivante" },
  onSelect: (item) => run(item.id),
});
```

## Grid

`MenuGrid` groups `Tile` cards under a `SectionHeading` for each section. Tiles wrap to fit the terminal. Arrow keys move to the nearest tile in that direction, even across sections. Clicking a tile highlights it and calls `onActivate` with its ID. The grid colors its scroll box's scrollbar from the theme, and an app that wants its own colors sets them after making the grid.

![The grid on Slate, light, with pending and up to date sections](/screenshots/terminal/grid-slate-light.png)

## Controls

Use Tab to move between `Button`, `Input`, `RadioGroup` and `Collapsible`. Press Enter or Space, or click, to press a button, pick a choice or open a collapsible. Button variants are `primary`, `neutral` and `destructive`.

![The controls on Base, dark: an input, a radio group, an open collapsible and two buttons](/screenshots/terminal/controls-base-dark.png)

## Dialogs

`Dialog` centers a panel over the current view. Opening a second dialog closes the first. Esc or a click outside closes the dialog and restores focus.

| Dialog | When to use it |
| --- | --- |
| `ChoiceDialog` | Pick from a list of options with descriptions, such as different ways to run an action. |
| `ConfirmDialog` | Ask a yes or no question. Focus starts on Cancel, so Enter alone won't confirm. Press `y` to confirm. Set `destructive` for an action that can't be undone. |

To translate a dialog, set `help` for the key hints along the bottom. `ConfirmDialog` also takes `confirmLabel` and `cancelLabel`:

```ts
new ConfirmDialog(renderer, {
  id: "remove",
  theme,
  destructive: true,
  confirmLabel: "Supprimer",
  cancelLabel: "Annuler",
  help: [
    { key: "y", action: "confirmer" },
    { key: "Tab", action: "changer" },
    { key: "Échap", action: "annuler" },
  ],
  onConfirm: remove,
});
```

![A choice dialog on Base, dark](/screenshots/terminal/choice-base-dark.png)

![A destructive confirmation on Slate, light](/screenshots/terminal/confirm-slate-light.png)

## Release notes

Open `ReleaseNotesDialog` [once after an update](/systems/behavior/notifications#whats-new), when the app is idle on its first screen. Never interrupt a command given on the command line. Add a menu entry to reopen the dialog.

Read the [release notes](/workflow/conventions/release-notes) with `@timmo001/groundwork-tokens/changelog`. `readSeenVersion` and `keepSeenVersion` from `@timmo001/groundwork-tokens/changelog-seen` track the last version seen in a file under `$XDG_STATE_HOME/<app>/`:

```ts
import { githubReleases, whatsNew } from "@timmo001/groundwork-tokens/changelog";
import {
  keepSeenVersion,
  readSeenVersion,
} from "@timmo001/groundwork-tokens/changelog-seen";
import { ReleaseNotesDialog } from "@timmo001/groundwork-tui";

const seen = await readSeenVersion("kestrel");

const releases =
  seen === undefined || seen === version
    ? []
    : await githubReleases(
        { owner: "timmo001", repo: "kestrel" },
        { after: seen, signal: AbortSignal.timeout(5000) },
      ).catch(() => []);

const shown = whatsNew({ current: version, seen, releases });

const dialog = new ReleaseNotesDialog(renderer, {
  id: "whats-new",
  theme,
  changelogUrl: "https://kestrel.timmo.dev/changelog",
  onClose: () => {
    if (shown.seen !== undefined) void keepSeenVersion("kestrel", shown.seen);
  },
});

if (shown.releases.length > 0) {
  dialog.show(shown.releases, shown.more);
} else if (shown.seen !== undefined) {
  // A first run shows nothing and keeps the version it's on
  await keepSeenVersion("kestrel", shown.seen);
}
```

For one release, the title includes the version. For several, the dialog lists each version and counts any earlier releases left out. Each entry shows its date, summary, highlights, breaking changes and link. Scroll with the arrows or Page Up and Page Down. Enter or Esc closes the dialog.

| Highlight | Label color |
| --- | --- |
| New | Accent |
| Changed | Text |
| Fixed | Green |
| Removed | Yellow |
| Security | Red |
| App-specific label | Muted |

Translate the dialog with `titleLabel`, `titleManyLabel`, `breakingLabel`, `notesLabel`, `moreLabel` and `help`. Set `locale` for dates.

## Toast

Use `Toast` only for a result the current view can't show, like a background command finishing. It shows one short `info`, `success` or `error` message in the top-right corner, then closes itself. A new message replaces the previous one.
