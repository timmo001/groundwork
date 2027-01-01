# @timmo001/groundwork-tokens

Groundwork's design tokens: the theme schema, the OKLCH solver that turns a
theme into every role in light, dark and Darker, and every core and optional
theme as CSS and JSON.

## Install

```sh
bun add -E @timmo001/groundwork-tokens
```

`effect` and `@effect/platform-node` are peer dependencies, which bun, npm and pnpm install by themselves. With npm, an app that stays on an older `effect` also needs `@effect/platform-node` pinned to that version.

## Use

The CSS sets every `--gw-*` custom property for each theme and mode, chosen by
`data-gw-theme` and `data-gw-mode`:

```ts
import "@timmo001/groundwork-tokens/themes.css";
```

```html
<html data-gw-theme="base" data-gw-mode="dark"></html>
```

A Home Assistant dashboard card follows the dashboard's theme instead. The
`home-assistant` export is the CSS for its shadow root, with every role on
the dashboard's own theme variables:

```ts
import { homeAssistantHost } from "@timmo001/groundwork-tokens/home-assistant";

static styles = [unsafeCSS(homeAssistantHost), css`...`];
```

`themes.json` holds the same solved themes as data, and
`themes.resolver.json` holds them as a Design Tokens resolver document in the
2025.10 format, for design and translation tools. The `runtime` export
solves and applies a theme in the browser, for apps that let people bring
their own:

```ts
import { parseTheme, runtimeTheme } from "@timmo001/groundwork-tokens/runtime";
```

The `groundwork-tokens` command builds an app's own theme files into every
target Groundwork ships for its own (CSS, JSON, TypeScript, QML, OpenTUI,
ANSI, Blume's tokens and Design Tokens), beside Groundwork's themes with
`--with-groundwork`. It runs on Bun. The `build` export does the same in
code, with no file system:

```sh
bun x groundwork-tokens build themes/kiln.json --out src/generated
```

```ts
import { build } from "@timmo001/groundwork-tokens/build";
```

`blumeThemeCss` from the `runtime` export renders a solved theme as Blume's tokens,
for a docs site on `@timmo001/docs-kit` whose app has its own theme, and
`blumeThemesCss` renders themes under `data-gw-docs-theme`, so the theme
picker can offer them. The
[docs-kit README](https://github.com/timmo001/groundwork/tree/main/packages/docs-kit#theme) shows the site script.

The `omarchy-current` export reads and watches the Omarchy theme a machine
is using, for apps outside a browser, such as a desktop app's main process or
a terminal UI. `pageTheme`'s `setOmarchyTheme` offers it in the view:

```ts
import {
  readOmarchyTheme,
  watchOmarchyTheme,
} from "@timmo001/groundwork-tokens/omarchy-current";
```

On a phone, the Android shell reads the system's dynamic color and
`pageTheme`'s `setAndroidTheme` offers it the same way, solved with
`androidRuntimeTheme` from the `runtime` export, which falls back when the
wallpaper's colors miss a contrast target.

The `translate` export maps a terminal palette (Ghostty, kitty, Alacritty,
foot or an Omarchy `colors.toml`) onto the roles as a mapped theme, and
works in the browser. The `desktop-themes` export finds a machine's
installed Omarchy and terminal themes on disk and translates them;
`distinctThemes` drops the ones an app already offers:

```ts
import {
  distinctThemes,
  readDesktopThemes,
} from "@timmo001/groundwork-tokens/desktop-themes";
```

The `choices` export holds the built-in themes as choices, the optional
themes' documents and `themeBootScript`, with no DOM types, for a server or
CLI that writes a page. The `page` export re-exports it beside `pageTheme`:

```ts
import {
  themeBootScript,
  themeChoices,
} from "@timmo001/groundwork-tokens/choices";

// The app's own theme first with no heading, then the core themes under
// Groundwork, then the optional ones under their families
const themes = themeChoices({ id: "bridge" });
```

The `changelog` export reads release notes in Groundwork's
[release notes format](https://groundwork.timmo.dev/workflow/conventions/release-notes)
for apps that show what's new after an update. It has no DOM and no file
system, so a page, a server, a TUI and a CLI share it. `githubReleases` reads
a repository's GitHub releases and `docsReleases` a docs site's changelog,
each into the summary, the highlights with their kind and tone, the breaking
changes and the rest of the notes. `whatsNew` picks the releases to show from
the running version and the last one seen, and `formatReleaseNotes` writes
them for a terminal in the 16 ANSI colors:

```ts
import {
  compareVersions,
  formatReleaseNotes,
  githubReleases,
  whatsNew,
} from "@timmo001/groundwork-tokens/changelog";

// Read only when there's an update to tell someone about
const updated = seen !== undefined && compareVersions(current, seen) > 0;

const releases = updated
  ? await githubReleases(
      { owner: "timmo001", repo: "kestrel" },
      { after: seen },
    )
  : [];

const shown = whatsNew({ current, seen, releases });

console.log(
  formatReleaseNotes(shown.releases, {
    color: process.stdout.isTTY && !process.env.NO_COLOR,
  }),
);

// Keep shown.seen as the version seen, when there is one
```

A TUI or CLI keeps the version seen in a file with `readSeenVersion` and
`keepSeenVersion` from the `changelog-seen` export, which needs a file system.
`keepSeenVersion` never moves it back, so two copies starting at once can't
undo each other.

A demo framed on a docs landing page's stage, `<DemoStage>` in
`@timmo001/docs-kit`, shares each change with the other frames through the
`stage` export. `joinStage` returns nothing anywhere else:

```ts
import { joinStage } from "@timmo001/groundwork-tokens/stage";

const stage = joinStage<Change>({
  // Make the change. Return the control it belongs to, to ring it briefly
  apply: (change, { at, replay }) => controlFor(change),
  // The first thing to press
  first: () => playButton(),
});

stage?.name; // "phone"
stage?.start; // count made-up readings from this, so frames agree
stage?.ready(); // once drawn
stage?.changed(change, "Playing Greensleeves, from the phone.", at);
stage?.leave();
```

The [landing pages page](https://groundwork.timmo.dev/workflow/landing-pages)
says what a demo has to do on a stage.

The themes, their roles and contrast targets are documented at
[groundwork.timmo.dev/design/themes](https://groundwork.timmo.dev/design/themes).
