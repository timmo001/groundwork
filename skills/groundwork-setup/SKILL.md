---
name: groundwork-setup
description: Set up a new repository on Groundwork, or finish one that's partly set up, following the Setup page step by step. Use when creating a repository, when asked to apply or finish Groundwork in a repository, or to check what a repository is still missing.
---

# Groundwork setup

The [Setup](https://groundwork.timmo.dev/setup) page is the checklist. Read it fresh (`get_page` on `/setup` through the `docs-groundwork` MCP server, or the page itself) rather than working from memory, and follow each step's linked page for the detail.

1. Find where the repository stands: start from `mise run setup:check -- <checkout>` in a Groundwork checkout, which lists the file-based steps still missing, then compare the rest of the page with the repository, its GitHub settings, CI and docs deployment. Note what's done, what's missing and what's waiting on a decision. A step that doesn't fit the repository, such as a docs site for a Renovate preset, goes under `skip` in its conventions file with the reason, once the owner agrees. Where the owner has switched on the `asking` check, it also lists rules about asking in `AGENTS.md` and release skills: take each out and keep the repository's own steps after a push.
2. Put the steps on the repository's tracking issue as a checklist, ticking what's already done.
3. Work through the missing steps in order, doing every part a step lists rather than only its headline: a theme change, for one, also covers the docs fonts and the brand images. Do everything the available tools can do, including GitHub settings and the docs site's Alchemy stack, and leave only what needs a person, such as the social preview upload, as an action for the user.
4. Don't build past a decision the repository hasn't made yet: a step that depends on one waits, and says which. Look and feel are always the owner's decisions, so ask before choosing the app's starting theme and which others it offers, whether users can upload their own, fonts, an icon set or the logo's colors, even when one seems obvious. A desktop app's webview, the system's or bundled Chromium, is the owner's call too: ask, with the trade-offs from the Desktop page's Choosing the webview section, rather than leaving the template's setting. When the app can't switch themes yet, offer to plan the theme step as an issue instead. Whether a phone or another device will connect is the owner's answer too, so ask it rather than assuming either way. Agent permissions are the owner's call too: show the rules from the page's Agent permissions section, filled in for this repository, and commit them only once confirmed.
5. Run the repository's checks after each step, then commit and push it as your own instructions say, run the repository's own steps after a push, and tick the step off with a link to its commit.

## Skills for each step

Load the skill a step needs when you reach it, where it's available:

| Step | Skill |
| --- | --- |
| 1. Create the repository | `github-repository-setup`, then `groundwork-conventions` for its kind and labels |
| 2. Tools and workspace | `install-timmo-oxlint-rules` for the Oxlint preset; `npm-jsr-first-publish` before a package's first release |
| 2. Android app | the `android-app` template's README and the `android-cli` skill, where available; store the release key in 1Password as well as the Actions secrets. For home screen widgets, follow the Home screen widgets page under Phones |
| 4. CI | `shared-workflows`, then `github-development-rulesets` once CI has run; the Deploying page for anything on Cloudflare |
| 5. Docs site | `docs-kit`, the Deploying page, and the [Alchemy docs](https://alchemy.run/llms.txt) for the stack; ask before each deploy from a machine |
| 7. Agent surface | the `cli-tool` template's README |
| 9. Theme | `groundwork-themes` |
| 10. Devices that connect | the Behavior page's Pairing section and `gw-pairing` on the Display page; ask the owner whether a phone or another device will connect, and skip the step when nothing will |
| Any step that builds or changes a screen | `groundwork-interfaces` |

When a step turns out to be missing from the page, or a repository does it differently for a good reason, change the page in Groundwork rather than only the repository, so the next one gets it too, following `groundwork-changes`.
