# Groundwork

The groundwork for designing and building apps, sites, CLIs, terminal UIs,
Omarchy panels and agents: tokens and themes, repository conventions, the docs
site and `@timmo001/docs-kit`. The READMEs document usage and development.

It's a starting point each app builds on in its own way, so keep it
customizable and expandable: a change adds a choice with today's behavior as
its default, never one locked for every app. Follow
`skills/groundwork-changes/SKILL.md` for every change.

## Repository

- It's public. Nothing personal goes in: no home paths, machine or host names,
  private repo details or private config.
- Use mise-pinned tools and Bun. Keep `bun.lock` in sync with the workspace's
  `package.json` files, and pin dependencies to exact versions. Published
  packages' `peerDependencies` take caret ranges.
- Use `mise run format` and `mise run check` for validation.
- Run only the tests a change touches, with `mise run test:unit`, `test:tear`,
  `test:browser` or `test:docs` and the names to run after it. Test files
  register by name through `scripts/test.ts`; see
  [Testing](docs/src/content/docs/workflow/testing.mdx) before adding one.
- Put each package under `packages/<name>/`.
- Use lowercase filenames, with kebab-case for multiword names.
- Open each hand-written source file with a short header comment saying what
  it is and, where it isn't obvious, why it's there: a `/** */` block before
  the imports (after any shebang) in TypeScript, the file's own comment syntax
  elsewhere. Component files name their element and docs page. Skip generated
  files, data files and one-line configs.
- Each element's class docstring documents its whole API for editor hovers and
  the Custom Elements Manifest: `@element`, `@summary`, then `@attr` (with its
  type), `@slot`, `@csspart`, `@cssprop` and `@fires` for each it has.
- Docs, comments and user-facing text use US English (color, behavior,
  center), matching CSS and the token names.
- Docs pages describe Groundwork on its own terms, never as taken from
  another system ("after Home Assistant's", "HA's scale"). A References
  section at the end lists other design systems' matching pages, as links to
  their docs and code, with no note on what was taken.
- Use the shared `@timmo001/oxlint-rules/configs/recommended` preset and its
  supported Oxlint peers.
- Track public work in issues with sub-issues and blocked-by relationships set;
  plans, research and decisions are attached to the issue. Ideas and feature
  requests go to Discussions where a repo has them on. Private work can stay in
  whatever tool fits (the Plannotator board and Inbox, notes and handoffs, or
  another tracker) until it lands on a public repo.

## Rollout

Changes made here reach their consumers by the end of the session, with no
go-ahead needed. This repository doesn't take reviews: don't open a
Plannotator diff review or ask for sign-off on a change. Before the session
ends, once `mise run check` passes:

1. Commit the session's own changes through `dot git commit`, leaving other
   sessions' work alone, and push.
2. When `packages/tokens`, `packages/ui`, `packages/tui`, `packages/pages`,
   `packages/pwa`, `packages/mobile`, `packages/auth`, `packages/desktop` or
   `packages/docs-kit` changed, release
   them together with the `groundwork-release` skill, which bumps the shared
   version and publishes it. Upkeep rolls each release out to its consumers.
3. When a registry item changed, run `mise run sync` and push each app.
4. Report what landed and anything flagged.

## Background Dev Servers

- Start the docs dev server with `mise run serve:docs`, which runs it through
  Pitchfork in the background and restarts it if it exits or stops responding.
  Don't run `mise run docs:dev` or `blume dev` in the foreground from an agent.
- Manage it with `mise run serve:docs:status`, `serve:docs:logs`,
  `serve:docs:restart` and `serve:docs:stop`.
- It's at `https://docs.groundwork.localhost` through the Pitchfork proxy, and
  `http://127.0.0.1:7350/` or the next free port without it. Test through the
  HTTPS address. Never add the proxy's own port, such as `:8443`: run
  `pitchfork proxy doctor`, then `pitchfork proxy setup -y`, to restore the 443
  redirect instead.

## Screenshots

- Desktop and terminal screenshots in `docs/public/screenshots/` sit in a
  window frame. Frame each raw capture once with
  `mise run frame -- <in.png> [out.png] --title <title> [--mode light]`
  (paths relative to `docs/`); framing a framed shot adds a second bar.

## Tokens and themes

- Themes are data in `packages/tokens/themes/*.json`, checked against the
  Schema in `packages/tokens/src/schema.ts`. Change a theme there, never in a
  generated file.
- `mise run gen` writes every target in `packages/tokens/generated/` and the
  generated theme and contrast pages in `docs/src/content/docs/design/themes/`.
  `mise run check` fails when they're stale or a core theme misses a contrast
  target.

## Conventions

- Repository kinds and the label manifest are data in `conventions/`. Every
  repository has a file in `conventions/repos/` with its kind; private ones
  live outside this repo in `$XDG_CONFIG_HOME/groundwork/conventions/repos`.
- `mise run check` fails when a label is defined two ways, a description
  breaks the voice, or two colors in a repository are too close in OKLab.

## Sync

- `registry.json` lists what apps can take; `packages/sync` copies items into
  apps with a `sync.json`, recording each copy in `sync.lock.json`.
- The QML panel components live in `qml/` and mirror both ways. Edit them here
  or in any copy, then run `mise run sync` and commit and push groundwork and
  each app.
- Other items only travel out. A flagged copy means an app edited one; move the
  edit into groundwork or a wrapper rather than overwriting it.

## docs-kit

The package lives in `packages/docs-kit/`. It's published with tokens, ui and
tui at one shared version; see the `groundwork-release` skill.

- There is no build; the package ships source.
- Keep `package.json` and `jsr.json` versions and exports in step.
- Keep the root export free of docs-tool dependencies. Put tool-specific code
  under its own entry point, such as `src/blume/`.
- Use scoped CSS in components rather than Tailwind utilities, since consumers'
  Tailwind may not scan `node_modules`.
- Keep site content, sidebars, logos and reference generators in the sites.
- Verify component, theme or config changes by building a site against a packed
  tarball, not a linked install.
- Keep `skills/docs-kit/SKILL.md` in step with the public API.
