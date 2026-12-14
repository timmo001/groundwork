---
title: Terminal components
description: The header, lists, grid, controls, dialogs and toast in @timmo001/groundwork-tui.
---

Each component takes the `Theme` from [`loadTheme`](/terminal#themes). The demo in `templates/tui-menu` uses every one.

## Taking only some

Each component is its own module, so an app imports only what it uses rather than the whole package and its dependencies, such as the fuzzy search behind `MenuList`:

```ts
import { Button } from "@timmo001/groundwork-tui/button.ts";
import { loadTheme } from "@timmo001/groundwork-tui/theme.ts";
```

## Your own look

The colors are the `Theme`'s roles, read when a component is built, so a theme with roles of its own restyles every component that takes it, and one passed to a single component restyles only that one:

```ts
const warm = { ...theme, accent: "#e8a33d", bgSelected: "#3a2f1f" };

new Button(renderer, { id: "save", theme: warm, label: "Save", variant: "primary" });
```

The components are OpenTUI renderables, so an app wraps one by adding it to a `BoxRenderable` of its own, beside its own content, and passes words through each one's options.

## Header

`HeaderBlock` shows the app's name as ASCII art when there's room, over `formatHeaderBar`: a breadcrumb of where you are, a status dot and details that drop off as the terminal narrows. `AppHeader` and `PaneHeader` are one-row titles for smaller views.

| Status `tone` | Shows |
| --- | --- |
| `ok` | A green dot, such as Ready or Connected |
| `pending` | A yellow dot, such as Connecting |
| `error` | A red dot, such as Offline |
| `off` | A muted dot |

## Lists

`MenuList` is a filterable list of two-line rows: an icon, a title and a description. Typing filters it, and the filter shows above it through `formatFilterBar`, always in place so the list doesn't move. Long lists page, and rows can sit under group headings. Enter or a click runs a row. `StatusList` is a plain list of labeled values.

`pageSize` turns paging on, and `pageLabels` sets the paging rows' text for an app in another language:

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

`MenuGrid` lays out `Tile` cards in sections, each under a `SectionHeading`. Tiles wrap to the terminal's width, and the arrow keys move to the nearest tile in that direction, across sections too. A click highlights a tile and calls `onActivate` with its id.

![The grid on Slate, light, with pending and up to date sections](/screenshots/terminal/grid-slate-light.png)

## Controls

`Button`, `Input`, `RadioGroup` and `Collapsible` take focus in turn with Tab. Enter or Space, or a click, presses a button, picks a choice or opens a collapsible. A button is `primary`, `neutral` or `destructive`.

![The controls on Base, dark: an input, a radio group, an open collapsible and two buttons](/screenshots/terminal/controls-base-dark.png)

## Dialogs

`Dialog` is a centered panel over the current view. Only one is open at a time: opening another closes the first, and a dialog never opens over a dialog. Esc or a click outside closes it, and focus goes back where it was.

- `ChoiceDialog` picks one of a list, each with a description, such as the ways to run an action.
- `ConfirmDialog` asks yes or no. Focus starts on Cancel, so Enter alone never confirms, and `y` confirms. Mark it `destructive` when the action can't be undone.

Every word a dialog shows can change, for an app in another language: `confirmLabel` and `cancelLabel` on `ConfirmDialog`, and `help` on all three for the key hints along the bottom.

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

`ReleaseNotesDialog` shows what's new after an update, from notes read with the `changelog` entry of `@timmo001/groundwork-tokens`. Each release shows its version and date, its summary, its highlights with their labels in their kind's color (New in the accent, Changed in the text color, Fixed in green, Removed in yellow, Security in red, and a label of the app's own muted), its breaking changes and its link. The body scrolls with the arrows and Page Up and Down, and Enter or Esc closes it. One release puts its version in the title, and several list theirs, with a line for the ones left out.

It opens once after an update, when the app is idle on its first screen and never over a command given on the command line, as [Behavior](/behavior/notifications#whats-new) sets out. A menu entry opens it again. `readSeenVersion` and `keepSeenVersion` from `@timmo001/groundwork-tokens/changelog-seen` keep the version seen in a file under `$XDG_STATE_HOME/<app>/`:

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

For an app in another language, `titleLabel`, `titleManyLabel`, `breakingLabel`, `notesLabel`, `moreLabel` and `help` change its words, and `locale` how dates read.

## Toast

`Toast` shows one short message in the top-right corner that closes itself: `info`, `success` or `error`. A new one replaces the old, so they never stack. Use one only for a result nothing on screen can show, such as a command run in the background. Anything the view itself can show, it shows.
