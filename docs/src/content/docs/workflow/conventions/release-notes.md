---
title: Release notes
description: Write one set of notes for GitHub, the docs changelog and the app's What's new view.
search:
  keywords:
    - changelog
    - What's new
    - GitHub releases
    - highlights
    - breaking changes
    - githubReleases
    - docsReleases
    - parseReleaseNotes
    - RSS
    - groundwork-release-notes
---

Write the notes once at release time. The docs site shows the full entry, and apps can extract the summary, highlights and breaking changes for [What's new](/systems/behavior/notifications#whats-new). Agents write them with the `groundwork-release-notes` skill.

## Release notes example [#the-format]

Start with one sentence. Add `### Highlights` for the biggest changes and [a `### Breaking` section](#breaking) only if someone needs to migrate. Give longer explanations their own headings.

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

## Write for the person updating [#writing-them]

Use the docs site's language and spelling. Leave out CI, tests and refactors unless they change what someone gets. The version, date and link come from the release or the changelog page, so don't repeat them in the body.

### Summary

Use the first paragraph to say what the release means for someone using it. That sentence appears beside the version after an update and in lists of releases.

### Highlights

Write the highlights last, drawing each from a section or bullet below. Under `### Highlights`, put one to five lines in the form `- **Kind:** text`, biggest change first. Aim for fewer than ten words each. Leave out links, issue numbers, names and the final period.

| Kind | Means | Tone |
| --- | --- | --- |
| New | Something you can do that you couldn't before | Accent |
| Changed | Something works differently | Info |
| Fixed | Something broken now works | Success |
| Removed | Something is gone | Warning |
| Security | A security fix | Danger |

Use the same tone for a [chip](/components/status#chip-and-dot) on the web and a line in a terminal. The parser keeps a project's own labels, such as Experimental, and gives them the neutral tone.

A release with nothing to highlight, such as a dependency update, leaves the heading out, and its summary stands alone.

### Breaking

Under `### Breaking`, give each break a bullet. Name what was removed or renamed, what replaces it and exactly how to migrate.

```md
### Breaking

- The `--port` flag is now `--listen`, which takes an address as well as a
  port. Change `--port 8080` to `--listen :8080`.
```

### Explanations and other changes [#the-rest]

Give each change worth explaining a `###` heading. Say what was wrong or missing, what changed and what it means in use. Include pictures where they help. Link issues and pull requests at the end of the section.

Put the rest under `### Other changes` as bullets with a bold lead. For a project with several packages or separate clients and a server, start each bullet with the part, as in `**ui**:` above. Skip install steps, contributor boilerplate and the list of every pull request. GitHub links to the full comparison.

## Where notes live

| Repository | Where to write the same Markdown body |
| --- | --- |
| Publishes GitHub releases | In the GitHub release. [docs-kit reads it by default](https://github.com/timmo001/groundwork/tree/main/packages/docs-kit#changelog) when the site [deploys](/workflow/deploying#docs-site). |
| Doesn't publish releases | Set `releases: false` in `docsConfig`. Write one `type: changelog` page per version in `docs/src/content/docs/changelog/`, such as `1-2-0.mdx` below. |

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

Both sources give each release a page under `/changelog/`, a row on the `/changelog` timeline and an item in `/changelog/rss.xml`.

## Read release notes in an app [#reading-them-in-an-app]

Import `githubReleases` to read GitHub releases or `docsReleases` to read the docs site's changelog, including entries written as pages. The `changelog` export of `@timmo001/groundwork-tokens` works in a web page, server, TUI or CLI.

```ts
import { githubReleases } from "@timmo001/groundwork-tokens/changelog";

const [latest] = await githubReleases({ owner: "timmo001", repo: "kestrel" });

latest?.highlights.map(({ label, tone, text }) => `${label}: ${text}`);
```

Each result includes the version, date, link, prerelease flag and these fields from `parseReleaseNotes`:

| Field | What the parser keeps |
| --- | --- |
| `summary` | Up to 280 characters from the opening paragraph. Empty if the notes start with a heading or a bullet list. |
| `highlights` | The first five items with a bold label and nonempty text. Each has a label, kind, tone and up to 120 characters of text. The colon can be inside or outside the bold text, or omitted. |
| `breaking` | The list under Breaking or Breaking changes, as plain text |
| `notes` | The Markdown without the summary and Highlights. It still includes the Breaking section. |

## References

- Blume: [Changelogs](https://useblume.dev/docs/advanced/changelog), [GitHub Releases](https://useblume.dev/docs/content/sources/github-releases)
- Keep a Changelog: [1.1.0](https://keepachangelog.com/en/1.1.0/)
- OpenCode: [Changelog](https://opencode.ai/changelog), [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/HEAD/CHANGELOG.md)
- Plannotator: [Releases](https://github.com/backnotprop/plannotator/releases)
