---
name: groundwork-release-notes
description: Write release notes in the Groundwork format for any repository, with a one-sentence summary, Highlights, Breaking, sections for changes worth explaining and Other changes. Use when writing release notes or a changelog entry for a release, or from a repository's own release skill.
license: Apache-2.0
compatibility: Needs git to read a repository's commits, and the GitHub CLI where it publishes GitHub releases. Reads the format from https://groundwork.timmo.dev/workflow/conventions/release-notes.
---

# Groundwork release notes

One set of notes serves the GitHub release, the docs changelog and an app's What's new view. The format and its reasons live in the [release notes page](https://groundwork.timmo.dev/workflow/conventions/release-notes); read it when anything below is unclear, and follow it over this summary. A repository's own release skill keeps its publishing steps and points here for the notes.

## Write them

1. Read the commits since the last release (its tag from `gh release list --limit 1` or `git describe --tags --abbrev=0`, or the newest page in `docs/src/content/docs/changelog/`, then `git log <tag>..HEAD`). Never use `--generate-notes`: it only lists merged pull requests and misses direct commits.
2. Open with one sentence saying what the release means for someone using it. It appears beside the version and in lists of releases.
3. `### Highlights`: one to five `- **Kind:** text` lines, biggest first. Kind is New, Changed, Fixed, Removed or Security (a project's own label, such as Experimental, also works). Keep each under about ten words, with no links, issue numbers, names or final period. Write them last, drawing each from a section or an Other changes bullet below. Leave the heading out when nothing stands out, such as a dependency update.
4. `### Breaking`, only when something breaks: one bullet per break, never prose, since `parseReleaseNotes` reads only list items. Each says what was removed or renamed, what replaces it and exactly how to migrate.
5. A `###` section for each change worth explaining: what was wrong or missing, what changed and what it means in use. Link issues and pull requests at the end of the section.
6. `### Other changes`: bullets with a bold lead. For a project with several packages, or a client and a server, give each part one bullet, such as `**ui**:`, saying what changed for someone using it.

Leave out CI, tests, refactors, repository-only work, install steps, contributor boilerplate and lists of every pull request, unless they change what someone gets. The version, date and link come from the release, so don't repeat them in the body.

Use the repository's docs language and spelling (Groundwork's is US English), and follow `writing-style`.

## Where the notes go

- A repository that publishes GitHub releases puts the Markdown body in the release.
- One that doesn't sets `releases: false` in `docsConfig` and writes a `type: changelog` page per version in `docs/src/content/docs/changelog/`.

Apps can read the notes with `githubReleases` or `docsReleases` from `@timmo001/groundwork-tokens/changelog`, which extract the summary, highlights and breaking changes with `parseReleaseNotes`. The page documents both.
