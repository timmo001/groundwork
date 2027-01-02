# @timmo001/docs-kit

Shared branding, layout and config for my documentation sites.

The root export renders brand images and doesn't depend on a docs tool. The
`blume` export holds the [Blume](https://github.com/haydenbleasel/blume) parts: a config helper, a
home page banner, a header GitHub link and a layout stylesheet. If the sites
move off Blume, the root export stays and a new tool gets its own entry point.

## Install

```sh
bun add -E @timmo001/docs-kit
```

The `blume` export needs the `blume` version in `peerDependencies`.

## Blume

### Config

`docsConfig` returns a full Blume config from the site details. Pass anything
else Blume accepts alongside them; it overrides the default it replaces, and
`agents`, `markdown`, `navigation` and `seo` merge one level deep.

```ts
import { docsConfig } from "@timmo001/docs-kit/blume";
import { defineConfig } from "blume";

export default defineConfig(
  docsConfig({
    title: "Triage",
    description: "Pull request triage from the terminal.",
    site: "triage.timmo.dev",
    github: { owner: "timmo001", repo: "triage" },
    navigation: {
      sidebar: ["/", "/getting-started"],
    },
  }),
);
```

The defaults:

- Light and dark logos from `public/logo-light.svg` and `public/logo-dark.svg`,
  with the title as the logo text.
- Content in `src/content/docs`, last-modified dates from git and external links
  opening in a new tab.
- GitHub's high-contrast code themes, since the default ones miss WCAG AA on
  comments and keywords. Set `markdown.code.theme` to change them.
- A Cloudflare Worker build for `https://<site>` (see [Deploy](#deploy)).
- `llms.txt`, the MCP endpoint at `/mcp`, WebMCP and agent readability on. Ask
  AI and page feedback off.
- Heading marks such as `[#id]` taken out of each built page's `.md` and
  `llms-full.txt`. The `.mdx` stays as written, and `blume dev` shows the marks.
- The repository's `skills/` folder published at
  `/.well-known/agent-skills/`, so `npx skills add https://<site>` installs the
  same skills as `npx skills add owner/repo`. The path is worked out from
  `github.dir` (`../skills` for a site in `docs/`). A skill there with the same
  name as the site replaces the docs skill Blume generates. Without the folder
  the build only warns. Set `agents.skills` to point somewhere else, or to
  `undefined` to publish only the generated skill.
- GitHub `branch` set to `main` and `dir` to `docs`, plus the header repository
  link.
- The repository's GitHub releases as the changelog, with a Changelog link
  pinned at the top of the sidebar (see [Changelog](#changelog)).
- Generated share cards using `src/assets/logo.svg`, and an organization logo at
  `/logo.png` (see [Brand images](#brand-images)).

### Changelog

Every site gets a changelog from its repository's GitHub releases, through
Blume's `githubReleases()` source: a page per release under `/changelog/`, the
`/changelog` timeline with every release newest first, a feed at
`/changelog/rss.xml`, and the releases in search, `llms.txt`, the docs MCP and
the JSON API at `/api/docs/pages/changelog/<version>.json`. The repository
comes from `github`, and a Changelog link sits at the top of the sidebar.
Write the release notes in the
[release notes format](https://groundwork.timmo.dev/workflow/conventions/release-notes),
so apps can read the same notes.

`releases` takes the rest of `githubReleases()`'s options, such as
`prereleases`, `limit` (100 by default) and `noindex`:

```ts
docsConfig({
  // ...
  releases: { prereleases: true, noindex: { minWords: 60 } },
});
```

A repository that doesn't cut releases writes each entry as a page instead, in
`src/content/docs/changelog/`, named for its version (`1-2-0.mdx`), with
`type: changelog` and the version and date in its frontmatter, and the same
body as a release's notes. Blume puts those in the same timeline and feed,
beside any releases, and stops the build when a page and a release would
share a route:

```mdx
---
title: 1.2.0
type: changelog
date: 2026-12-11
changelog:
  version: 1.2.0
---

Overlays fit a phone better, and the back gesture closes them.

### Highlights

- **New:** Android's back gesture closes popovers, dialogs and sheets
```

Set `releases: false` for such a repository to skip reading GitHub, and add
the Changelog link yourself with `navigation.featured` once it has entries.
A site's own `navigation.featured` replaces the default link, so include it
there to keep it. Blume's top-level `changelog` option sets the timeline's
title and description.

Blume reads releases without a token, which works for a public repository.
Set `GITHUB_TOKEN` in the build's environment for a private one, or to stay
clear of GitHub's rate limit for requests without one; without it, Blume
warns and carries on. A build that can't reach GitHub and has nothing cached
ships an empty changelog with a warning rather than failing. The site
rebuilds its changelog on each deploy, so deploy it when a release is
published, as [Deploying](https://groundwork.timmo.dev/workflow/deploying#docs-site)
shows.

### Components

Blume reads `components.ts` without running it, so import the components there
directly:

```ts
import HeaderSearch from "@timmo001/docs-kit/blume/header-search.astro";
import HomeBanner from "@timmo001/docs-kit/blume/home-banner.astro";
import { defineComponents } from "blume";

export default defineComponents({
  layout: {
    PageHeader: HomeBanner,
    Search: HeaderSearch,
  },
});
```

- `HomeBanner` shows the logo, title and description across the top of the home
  page and hides the page's own heading and lede. Other pages render nothing.
- `HeaderSearch` keeps Blume's search and adds a GitHub link after it when the
  config has a repository.

`DemoFrame` shows an app's live demo, or any whole page, in a frame with Open
full screen and Reset above it. It passes the docs' theme and mode to the
frame. Import it from `@timmo001/docs-kit/blume/demo-frame.astro` in
`components.ts` and add it to `mdx` there, rather than importing it on a page.
[App demos](https://groundwork.timmo.dev/workflow/app-demos) covers building
the demo and lists its props, slots and CSS properties.

```mdx
<DemoFrame
  src="/embeds/demo/"
  title="My app demo"
  storage-prefix="my-app-demo:"
/>
```

`DemoVideo` shows a recording of an app: a `gw-video` without Save, with a
caption under it and the transcript, which is its content, folded away. It
starts muted, with the browser's mute control ready to turn sound on, and `loop`
makes it a silent loop that starts when it's on screen and stays still for
someone who asks for less motion. `width` and `height` hold its space, and
without JavaScript it's a plain muted video. Import it from
`@timmo001/docs-kit/blume/demo-video.astro` in `components.ts`, as
`DemoFrame`. [App demos](https://groundwork.timmo.dev/workflow/app-demos#video)
lists its props and says which of the two to use. A clip in the docs folder's
`demos/manifest.json`, which `groundwork-pages demo` writes, needs only its
name: `<DemoVideo demo="example" />`.

```mdx
<DemoVideo
  src="/videos/swipe.mp4"
  poster="/videos/swipe.jpg"
  captions="/videos/swipe.vtt"
  width="390"
  height="844"
  title="Swiping a row away"
  loop
>

A finger swipes a row to the left, and the list closes the gap.

</DemoVideo>
```

`MovedSections` sends old links to a section, such as `/#get-started`, on to
where the section went. Import it from
`@timmo001/docs-kit/blume/moved-sections.astro` in `components.ts`, as
`DemoFrame`, and put it on the page that had the sections:

```mdx
<MovedSections
  sections={{
    "get-started": "/#install",
    features: "/features",
  }}
/>
```

Each key is an old id, without its `#`, and each value the new address. An id
that's still on the page doesn't move, and the new address replaces the old
one in history, so Back goes where it would have. It draws nothing, and with no
list it adds nothing.

A landing page is a page with `mode: custom` built from these, each imported
from `@timmo001/docs-kit/blume/<file>.astro` and added to `mdx` the same way:

| Component        | File              | What it is                                                  |
| ---------------- | ----------------- | ----------------------------------------------------------- |
| `LandingOpening` | `landing-opening` | The headline, the stage under it and the page's main links  |
| `DemoStage`      | `demo-stage`      | Frames of the app's demo that share what you change in them |
| `InstallSwitch`  | `install-switch`  | Install commands by platform and variant                    |
| `InstallOption`  | `install-option`  | One of its panels                                           |
| `FeatureGrid`    | `feature-grid`    | What the app does, in a grid                                |
| `Feature`        | `feature`         | One of its entries, with a link into the docs               |
| `Question`       | `question`        | A question and its answer, as a details element             |

`HomeBanner` renders nothing on a `mode: custom` home page. A demo takes its
side of the stage with `joinStage` from `@timmo001/groundwork-tokens/stage`.
[Landing pages](https://groundwork.timmo.dev/workflow/landing-pages) has a
whole page, the props and what a demo has to do.

All use scoped CSS, so they don't rely on Tailwind scanning `node_modules`.

### Theme

Import the layout styles from the site's `theme.css`:

```css
@import "@timmo001/docs-kit/blume/theme.css";
```

This widens the content column on large screens and keeps the "On this page"
rail next to the content. The banner's full-width layout relies on these
columns.

On a touch screen it also gives Blume's Copy code button, and the header's
logo link, menu, search and GitHub buttons, 44px to press without changing how
they look; the theme's mode buttons get that height. `--gw-target-min` sets the
size for smaller ones, and `0px` turns it off.

Then import the Groundwork theme of the app the site documents, such as Base,
Glazing, Survey, Slate, Bridge or Snag:

```css
@import "@timmo001/docs-kit/blume/themes/bridge.css";
```

It sets Blume's colors, radius and fonts from the theme in light, dark and
Darker, and the color of links in page text, so leave `theme.accent` out of
`blume.config.ts`. The fonts are stacks,
so load the theme's font files in `theme.css` too, for example with
`@import "@fontsource-variable/inter";`. Use Base until the app has a theme of
its own.

An app whose own theme isn't in Groundwork's set keeps its theme document in
the app and renders it with `blumeThemeCss` from
`@timmo001/groundwork-tokens/runtime`, in place of a docs-kit theme. Blume
copies `theme.css` into its own build folder, so a relative `@import` of a
generated file there breaks the build. Have a site script write the rules into
`theme.css` itself, between two marker comments, and run it before `dev`,
`build` and `check`. Fail the script on a missed contrast check, so a theme
that reads badly never ships:

```css
/* theme.json, rendered by scripts/theme.ts: start */
/* theme.json, rendered by scripts/theme.ts: end */
```

```ts
import { readFile, writeFile } from "node:fs/promises";

import {
  blumeThemeCss,
  parseTheme,
  runtimeTheme,
} from "@timmo001/groundwork-tokens/runtime";

const start = "/* theme.json, rendered by scripts/theme.ts: start */";
const end = "/* theme.json, rendered by scripts/theme.ts: end */";

const parsed = parseTheme(await readFile("theme.json", "utf8"));

if (parsed._tag === "Failure") throw new Error(String(parsed.failure));

const { theme, css: tokens, checks } = runtimeTheme(parsed.success);
const misses = checks.filter((check) => !check.passes);

if (misses.length > 0) throw new Error(`Contrast misses: ${misses.length}`);

const css = await readFile("theme.css", "utf8");
const from = css.indexOf(start);
const to = css.indexOf(end);

if (from === -1 || to < from) throw new Error("theme.css has no markers");

const rendered = `${css.slice(0, from + start.length)}\n${blumeThemeCss(theme)}\n${tokens}\n${css.slice(to)}`;

if (rendered !== css) await writeFile("theme.css", rendered);
```

Blume type-checks site scripts without Bun's types, so use `node:fs` rather
than `Bun.file`.

`blumeThemeCss` colors Blume's own page. `runtimeTheme`'s `css` is the
Groundwork tokens under `data-gw-theme` set to the theme's id, which the
theme picker sets on itself, so its `gw-select` and `gw-segmented` find
their surfaces. Without it, a site whose theme isn't one of Groundwork's
gets a picker whose dropdown has no background.

To offer an app's own theme in the theme picker beside Groundwork's, write
`blumeThemesCss([theme])` between the markers as well. It puts the theme's
rules under `data-gw-docs-theme` set to its id, as `all.css` does for
Groundwork's, so the theme can be listed in `themes` like any other.

`HeaderSearch` adds a mode picker next to Blume's light and dark toggle, with
Auto, Light, Dark and Darker. Auto follows the system setting. To let readers pick the theme as well, import every
theme after the site's default and pass the themes to `HeaderSearch` from a
wrapper component. `all.css` has the core and optional themes.

```css
@import "@timmo001/docs-kit/blume/themes/base.css";
@import "@timmo001/docs-kit/blume/themes/all.css";
```

Every Groundwork picker lists themes the same way: the site's own theme first,
alone with no heading, then Groundwork's core themes under Groundwork, then
the optional ones under their families. `themeChoices` from
`@timmo001/groundwork-tokens/choices` gives them in that order, from the
site's theme: a Groundwork theme as `{ id }`, which leaves the Groundwork group, or a
choice of the site's own. The choices carry each optional theme's `family`,
which groups it in the select, and `mode` for one that comes in one scheme
only, such as Catppuccin Latte. Picking that theme moves the page into its
scheme, and the other modes can't be picked while it's in use. An empty
`family` lists a theme with no heading, and themes without one go under
`group`, which defaults to Groundwork. From seven themes the select has a
search field, which also finds themes by family, or by `light` or `dark`.

```astro
---
import { themeChoices } from "@timmo001/groundwork-tokens/choices";
import HeaderSearch from "@timmo001/docs-kit/blume/header-search.astro";

// Or a theme of the site's own: themeChoices({ id: "dotfiles", name: "Dotfiles" })
const themes = themeChoices({ id: "bridge" });
---

<HeaderSearch {...Astro.props} themes={themes} defaultTheme="bridge" />
```

For a site in another language, `HeaderSearch` takes the text it shows:
`label` for the theme select, `modeLabel` for the mode control, `modeLabels`
for each mode (`{ auto: "Automatisch" }`), `unavailableHint` for a mode the
theme doesn't come in (with `{mode}` and `{scheme}` filled in) and
`githubLabel` for the GitHub link. Each defaults to its English text.

Set these in `theme.css` to change the banner. The banner shows the logo from
the site's Blume `logo` config, at its own aspect ratio;
`--home-banner-logo-size` sets its height.

```css
.home-banner {
  --home-banner-logo-size: 20rem;
  --home-banner-height: 30rem;
  --home-banner-background: #e4e4e7;
  --home-banner-background-dark: #09090b;
  --home-banner-title-color: #18181b;
  --home-banner-title-color-dark: #ffffff;
  --home-banner-description-color: #3f3f46;
  --home-banner-description-color-dark: #d4d4d8;
}
```

## Sources and footnotes

Credit people and cite sources with plain Markdown footnotes, in `.md` and
`.mdx` alike. They also render on GitHub[^github] and stay in the Markdown that
agents read. The theme gives the list a heading, gives each number and its link
back 24px to press[^target] and marks where a jump landed.

Add a footnote when:

- a sentence rests on a particular source: a quote, a number, a finding or a
  claim someone could doubt
- something on the page is someone else's work: code, an idea, a design, a
  picture or a pull request

A link that already names its tool or page in the text needs none, nor do
your own pages.

A footnote says who, which part is theirs, and links straight to it, with the
year where it matters. Claim only what the source shows, so open it before you
write. Put one number in a place: where a sentence has two sources, one
footnote names both.

A References section stays for what a whole page is based on, and doesn't
repeat a source a footnote names. Where every entry in it backs one particular
sentence, make them all footnotes and drop the section. A footnote doesn't
replace a notice a license asks for.

Put `[^name]` in the sentence and what it says at the end of the file:

```md
Text links in a sentence are exempt from the 24px minimum.[^target]

[^target]: W3C, [Understanding Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), WCAG 2.2.
```

## Deploy

`docsConfig` builds a Cloudflare Worker into `dist/`: Blume wraps Astro's
Worker in its Markdown negotiation and lists the paths that skip it in
`dist/server/wrangler.json`. `blumeWorker` from `@timmo001/docs-kit/blume/worker`
reads that file back as the settings a Worker resource takes, with absolute
paths: the built entry with bundling off, its compatibility date and flags,
and the assets folder with the routes that run the Worker first. Spread it into
an [Alchemy](https://alchemy.run) Worker in `alchemy.run.ts` and add the name
and domain:

```ts
import * as Cloudflare from "@alchemy.run/cloudflare";
import { blumeWorker } from "@timmo001/docs-kit/blume/worker";
import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";

export default Alchemy.Stack(
  "triage-docs",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const docs = yield* Cloudflare.Worker("Docs", {
      name: "triage-docs",
      domain: "triage.timmo.dev",
      ...(yield* Effect.promise(() =>
        blumeWorker(new URL("dist/", import.meta.url)),
      )),
    });

    return { url: docs.url };
  }),
);
```

Build the site first, then `alchemy deploy`. `blumeWorker` takes the build
folder, `dist` in the working directory by default. It only reads files, so
any other deploy tool can use what it returns.

## Brand images

`writeBrandImages` renders PNGs from a square SVG logo with a `viewBox`: Open
Graph and GitHub social preview cards, a 512px logo and an Apple touch icon.
Leave an output out to skip it.

```ts
import { writeBrandImages } from "@timmo001/docs-kit";

await writeBrandImages({
  logo: "src/assets/logo.svg",
  title: "Triage",
  tagline: ["Pull request triage", "from the terminal."],
  site: "triage.timmo.dev",
  background: "#18181b",
  accent: "#d97706",
  outputs: {
    socialPreview: "../.github/social-preview.png",
    logo: "public/logo.png",
    appleTouchIcon: "public/apple-touch-icon.png",
  },
});
```

Blume makes its own per-page share cards, so a Blume site only needs `og` for
links outside the docs. GitHub doesn't read the social preview from the
repository; upload it under the repository settings.

## Development

See the [repository README](https://github.com/timmo001/groundwork#development).

[^github]: GitHub, [Footnotes now supported in Markdown fields](https://github.blog/changelog/2021-09-30-footnotes-now-supported-in-markdown-fields/), 2021.

[^target]: W3C, [Understanding Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html): WCAG 2.2 asks for 24 by 24 CSS pixels and exempts links in a sentence.
