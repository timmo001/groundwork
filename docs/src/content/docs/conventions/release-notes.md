---
title: Release notes
description: One format for every release's notes, read by people on the docs site's changelog and by apps showing what's new.
---

Every release's notes follow one format, so they read the same on GitHub and in the docs site's changelog, and an app can pull out what's new to show after an update. Apps read three parts: the summary, the highlights and the breaking changes. Everything else is for people.

## Where notes live

- **A repository that cuts releases** writes the notes in its GitHub release. The docs site reads them into its changelog, as docs-kit does [by default](https://github.com/timmo001/groundwork/tree/main/packages/docs-kit#changelog).
- **A repository that doesn't** writes each entry as a page in `docs/src/content/docs/changelog/`, named for its version (`1-2-0.mdx`), with `type: changelog` and the version and date in its frontmatter, and the same body.

Either way, each release gets a page under `/changelog/` on the docs site, a row in the `/changelog` timeline and an item in its feed at `/changelog/rss.xml`. The notes are written once, at release time, and never copied anywhere else.

```mdx
---
title: 1.2.0
type: changelog
date: 2026-12-11
changelog:
  version: 1.2.0
---

Overlays fit a phone better, and the back gesture closes them.
```

## The format

```md
Overlays and pickers fit a phone better, and the back gesture closes them.

### Highlights

- **New:** Android's back gesture closes popovers, dialogs and sheets
- **Changed:** Pickers no longer pop up a phone's keyboard
- **Fixed:** The app bar no longer widens a narrow page

### Back closes overlays

An open popover, dialog, sheet or menu now closes on Android's back
gesture, the same as Esc, where the browser has `CloseWatcher`.

### Search fields and the phone keyboard

`gw-option-list`, `gw-select` and `gw-command-menu` take `focus-search`
(`auto`, `always` or `never`). `auto`, the default, still focuses the
search field, but not where there's no keyboard attached, so a phone's
keyboard doesn't cover the list as it opens. See
[Inputs](https://groundwork.timmo.dev/components/inputs/).

### Other changes

- **ui**: `gw-app-bar`'s actions and `gw-command-button`'s label can
  shrink. Bottom sheets stay within the visual viewport. A `multiple`
  `gw-select` gets a Done button beside Clear, labeled with `done-label`.
- **tokens**, **tui**, **pages**, **pwa**, **mobile**, **auth**,
  **desktop** and **docs-kit**: released at the same version, with no
  changes.
```

### Summary

The first paragraph: one sentence, in plain words, on what the release means for someone using it. It's what an app shows beside the version after an update, and what a list of releases shows for each.

### Highlights

A `### Highlights` heading, then one to five lines, each `- **Kind:** text`, biggest change first. Each is under about ten words, in the words someone using it would use, with no links, issue numbers or names, and no period at the end.

| Kind | Means | Tone |
| --- | --- | --- |
| New | Something you can do that you couldn't before | Accent |
| Changed | Something works differently | Info |
| Fixed | Something broken now works | Success |
| Removed | Something is gone | Warning |
| Security | A security fix | Danger |

Each kind has one tone wherever it shows, from a chip on the web to the color of a line in a terminal. A kind that isn't one of these is kept as written, in the neutral tone, so a repository can add its own, such as Experimental.

A release with nothing to highlight, such as a dependency update, leaves the heading out, and its summary stands alone.

### Breaking

Only when something breaks: a `### Breaking` section, with a bullet for each break saying what was removed or renamed and what replaces it, as a migration someone can follow without asking.

```md
### Breaking

- The `--port` flag is now `--listen`, which takes an address as well as a
  port. Change `--port 8080` to `--listen :8080`.
```

### The rest

- **A section for each change worth explaining**, under its own `###` heading: what was wrong or missing, what changed, and what it means for someone using it. Pictures are welcome. Links to the issues and pull requests go at the end of the section.
- **`### Other changes`** for the rest, as bullets with a bold lead. A repository with several parts, such as Groundwork's packages or an app's server and clients, leads each bullet with the part, as `**ui**:` does above.
- **Nothing else.** No install steps, no list of every pull request and no contributor boilerplate: the release page on GitHub links the full comparison.

The version, the date and the link come from the release itself, or from a page's frontmatter, so the notes never repeat them.

## Reading them in an app

The `changelog` export of `@timmo001/groundwork-tokens` reads notes in this format, for a page, a server, a TUI or a CLI alike. `githubReleases` reads a repository's GitHub releases, and `docsReleases` reads its docs site's changelog, which covers a repository that writes pages instead. Each release comes back as its version, date, link, summary, highlights with their kind and tone, breaking changes, and the rest of the notes as markdown.

It reads leniently, so a slip in one release never breaks what an app shows:

- A highlight that isn't `**Kind:** text` is left out.
- Highlight text past 120 characters is cut, and highlights past the fifth are dropped.
- Notes without a summary paragraph, such as ones that open with a list, have an empty summary.

[Behavior](/behavior/notifications#whats-new) sets out when an app shows what's new.

```ts
import { githubReleases } from "@timmo001/groundwork-tokens/changelog";

const [latest] = await githubReleases({ owner: "timmo001", repo: "kestrel" });

latest?.highlights.map(({ label, tone, text }) => `${label}: ${text}`);
```

## Writing them

- Describe what changed for someone using it, not how the code changed. Leave out work they never see, such as CI, tests and refactors, unless it changes what they get.
- Write the highlights last, from the sections, so each one has a section or a bullet behind it.
- Write in the docs site's language and spelling, since the notes become pages there.

## References

- Blume: [Changelogs](https://useblume.dev/docs/advanced/changelog), [GitHub Releases](https://useblume.dev/docs/content/sources/github-releases)
- Keep a Changelog: [1.1.0](https://keepachangelog.com/en/1.1.0/)
- OpenCode: [Changelog](https://opencode.ai/changelog), [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/HEAD/CHANGELOG.md)
- Plannotator: [Releases](https://github.com/backnotprop/plannotator/releases)
