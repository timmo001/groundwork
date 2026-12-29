# Message templates

Each kind of message, filled in. Swap the words; keep the order. Send a message only when something lands, something changes what the reader would do, or the work stops, finishes or needs them.

## Opener

When the work starts, with the thread's checklist.

```markdown
Moving the settings page onto the new layout. Steps are on the checklist.

<details>
<summary>Recap</summary>

You asked for the settings page on the new layout, keeping today's
shortcuts, with the old page gone once it's done.

</details>
```

When a job or another agent started the work, the recap says so. Leave out where the work runs: the Inbox shows it.

## Landed

When something the reader asked for happens: a commit, a push, a release, a check they asked for. Things that land together share one message. A code change the reader hasn't seen yet goes as [a change that landed](#a-change-that-landed) instead.

```markdown
:::success
Pushed to `main` as `3f2a1c0`. It deploys on the next release.
:::
```

## Blocker

When something stops a step or changes what the reader would do.

```markdown
:::warning
The type check fails on `main` before this change, so it can't vouch for it.
:::

I'm carrying on with the rest, and the walkthrough will say which check didn't run.
```

A question follows only when the work really can't go on, as its own message.

## Picked up

When a session takes over a thread another one started, after reading it.

```markdown
Picked up from the earlier session. The question about the old page is still waiting on you.
```

## Report

Findings, a diagnosis or a review.

```markdown
The filter runs before the logs are decoded, so encoded lines never match.
Nothing is changed yet.

- The same pattern is in the system log view, untested.
- It doesn't reproduce in Firefox.

| Browser | Reproduces |
| --- | --- |
| Chromium | Yes |
| Firefox | No |

<details>
<summary>How I found it</summary>

The trace, the lines involved and what I ruled out.

</details>

[The whole report](findings.html)
```

At most three things worth a look, and none when nothing is. The table only when it's faster than words. The full report is an attached page (`groundwork-pages`).

## A change that landed

A walkthrough: a guide sent with `submit_guide`, one per repository, with the change's exact diff in `patch` and no `review`, so it takes no verdict. Not `walkthrough: true`, which shows code as it is now, without a diff. Take the patch from the commits either side of what landed (`git diff <before> <after>`): a merge base with the branch it's now on leaves it empty. Its `body` has no box and nothing to press:

```markdown
The settings page is on the new layout, and the old page is gone. It's
`3f2a1c0` on `main`, live on the staging site.

<details>
<summary>Recap</summary>

You asked for the settings page on the new layout, keeping today's
shortcuts, with the old page gone once it's done.

</details>

<details>
<summary>What changed</summary>

- **New layout:** `src/pages/settings.ts` uses the two-column frame and keeps all existing keyboard shortcuts.
- **Removed:** deleted `src/pages/settings-legacy.ts` and its route in `src/router.ts`.
- **Not changed:** account billing stays on its own page.

</details>

<details>
<summary>Checks</summary>

- Lint, types and tests pass
- Checked the page in both themes

</details>

To change or undo it, just reply.
```

Include a **Recap** fold (what was asked for) and a **What changed** fold (what was built or edited and where it lives, plus anything left out), so the reader can see what changed and where without opening the diff first.

Each piece of work gets its own thread. Small fixes needn't each have a thread or a walkthrough: they can share one plain summary message, each line linking to its commit. The walkthrough is the wrap-up too, and its thread stays unresolved so it can be read.

The guide itself:

- `intent` says what was asked, in the asker's words where they fit.
- The first chapter is the part worth reading; glue and config come last, together.
- A `> [!WARNING]` only on a real behavior or contract change, saying where to slow down.
- Line `notes` where a hunk's reason isn't obvious, with where the reason came from.
- A `diagram` on a chapter that's a flow of three or more steps.
- `overview.text` lists the checks run and anything left unchecked.
- Don't attach a patch file: the guide already shows the diff.

## A change, for review

A guided review (`submit_guide` with `review: true`), one per repository, when the reader's instructions ask to approve a change before it's pushed. Build the guide as above, with the diff against the branch's base in `patch`. Its `body` is a short report ending in what Approve does:

```markdown
The settings page is on the new layout, and the old page is gone.

| Repository | Files | Lines |
| --- | --- | --- |
| app | 9 | +310 / -120 |

(The Recap, What changed and Checks folds, as above.)

Approve commits and pushes to `main`.
```

On the main branch or a branch with an open pull request, add the box from `questions.md` under it. Attach a patch only when a browser review opens too.

## Wrap-up

When the work is done. Then resolve the thread.

```markdown
:::success
The settings page is on the new layout, and the old one is gone.
:::

| Repository | Landed |
| --- | --- |
| app | `3f2a1c0`, pushed |

Nothing is left.
```

When work is left, say where it stopped in a line, and end with a multi-select question naming what could happen next.
