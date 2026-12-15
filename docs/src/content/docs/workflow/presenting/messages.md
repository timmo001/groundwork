---
title: Messages
description: Write a Plannotator Inbox update, ask one question at a time and explain what Approve does on a guided review.
search:
  keywords:
    - Plannotator Inbox
    - agent updates
    - templates
    - questions
    - read-back
    - guided review
    - sign-off
    - commit only
    - checklist
    - blocker
---

Start a Plannotator Inbox message with the outcome. Someone reading on a phone should know what happened and whether you need an answer without opening the session.

## Message structure [#the-parts-in-order]

Use the same order and tones as a Groundwork [page](/workflow/presenting/pages). Include only the parts you need. Skip bold labels at the start of each line.

| In order | What to include |
| --- | --- |
| Outcome | One plain first line without a label |
| At most one box | A finished step or a problem, in the [matching tone](#tones) |
| Table or short list | Comparisons and results that are faster to scan than sentences |
| Folds | The original request, evidence, checks and how you found the answer. Always fold the recap. |
| Attachments | The full report, plan or patch |
| Card | A question, a plan to start or an action only the reader can take. Put it last. |

## Tones

Use the Inbox's own controls. A box takes paragraphs and lists, not tables. Its small-cap label is the message's only title.

| Groundwork | In the Inbox | When |
| --- | --- | --- |
| Success | A green box, `:::success` | Something landed or finished |
| Warning | An amber box, `:::warning` | A blocker or a risk |
| Danger | A red box, `:::danger` | Something broke |
| Info | No box: the plain first line | Everything else |
| Expansion | A fold, `<details>` with a `<summary>` | The recap, evidence, checks |
| Facts and tables | A Markdown table | Numbers, before and after, per-repository results |
| Diagram | A fenced `mermaid` block | A [flow](/workflow/presenting/visuals#diagrams), starting with the overview |
| Cards | The Inbox's question, plan, action and run cards, and the guided review | Anything the reader answers or presses |

## Templates

Open the thread with a checklist and track progress there. Send a message when something lands, the reader needs to act, the findings change what they'd do or the work stops or finishes.

| When | Template |
| --- | --- |
| Starting or resuming work | [Opener](#opener) or [handoff](#threads-across-sessions) |
| A requested step finishes or stalls | [Landed](#landed) or [Blocker](#blocker) |
| Sharing findings or a code change | [Report](#report) or [guided review](/workflow/presenting/messages#a-change-for-review) |
| The reader needs to choose | [Decision](#decision) |
| Everything is done | [Wrap-up](#wrap-up) |

### Opener

Send the first message with the thread's checklist. If a job or another agent started the work, say so in the recap.

```markdown
Moving the settings page onto the new layout. Steps are on the checklist.

<details>
<summary>Recap</summary>

You asked for the settings page on the new layout, keeping today's
shortcuts, with the old page gone once it's done.

</details>
```

### Landed

Group requested steps that finish together in one message, such as a commit and push, a release or a check.

```markdown
:::success
Pushed to `main` as `3f2a1c0`. It deploys on the next release.
:::
```

### Blocker

Say what the problem rules out and what can still go ahead. Ask a question in a separate message only if the blocker stops the work.

```markdown
:::warning
The type check fails on `main` before this change, so it can't vouch for it.
:::

I'm carrying on with the rest, and the review will say which check didn't run.
```

### Report

For findings, a diagnosis or a review, list up to three things worth a closer look. Skip the list if there's nothing to flag. Attach the full report as a [page](/workflow/presenting/pages).

```markdown
The filter runs before the logs are decoded, so encoded lines never match.
Nothing is changed yet.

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

### Guided review of a change [#a-change-for-review]

Send one guided review per repository so the reader can approve each separately. Each chapter sits beside the actual diff, with line comments, **Approve** and **Send feedback**. End the short report with [what Approve does](#sign-off).

```markdown
The settings page is on the new layout, and the old page is gone.

| Repository | Files | Lines |
| --- | --- | --- |
| app | 9 | +310 / -120 |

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

Approve commits and pushes to `main`.
```

Include a **Recap** fold and a **What changed** fold (what was built or edited and where it lives, plus anything left out), so the reader does not have to open the diff just to know what was done.

### Decision

Send the question last, in its own message. Give the reader a sentence or two on the trade-off, then the card.

```markdown
:::question
Where should the edit that loses a sync conflict go?

It decides whether a lost edit can come back. Today it's dropped.

- [ ] Nowhere - as today
- [ ] On the device, for 30 days - cheap, no server change
- [ ] On the server, per person - needs a retention policy

Recommended: On the device, for 30 days
Why: it brings lost edits back without a server change.
Stakes: whether a lost edit can come back.
Holds up: the sync change
:::
```

### Wrap-up

```markdown
:::success
The settings page is on the new layout, and the old one is gone.
:::

| Repository | Landed |
| --- | --- |
| app | `3f2a1c0`, pushed |

Nothing is left.
```

Resolve the thread once nothing is left. If work remains, say where it stopped and ask which steps to take next in a separate `:::question-multi` message.

## Questions

Keep **one question open at a time**. Wait for the answer before posting anything else to that thread. Keep options in their natural order. Use `Recommended:` and `Why:` so the card marks the recommendation.

| Situation | What the card needs |
| --- | --- |
| Work must wait | `Stakes:` for what the answer affects. Use `Holds up:` for the step that waits or `Stopped:` if nothing can continue. |
| Choosing a look | One [picture choice or prototype](/workflow/presenting/visuals) per option |
| Proposing a visible change | `Where:`, `Before:` and `After:` showing the change in context |
| The reader is thinking aloud | A read-back in their words, covering the whole design so far. Offer "Yes, that's it" and "Close, but needs changes". |
| One action is the default | Offer the opposite as an unchecked box, such as "Commit only, don't push". A checked box means the reader already decided. |

## Show what a proposal refers to [#pointing]

Link to the detail behind the proposal, mark the recommended option where the reader sees it and show a picture, such as a screenshot. Repeating the summary alone leaves the reader to find the change.

## Threads across sessions

Use `<repository or area>: <the work>` for the thread name, such as `app: settings layout`. The same name finds the same thread across sessions. Read it before taking over, then say where the work stands:

> Picked up from the earlier session. The guided review is still waiting on you.

Name the subject in every message. A card read alone can't rely on "this", "the above", "as I said" or "see chat". Use `owner/repo#123` or the full URL for an issue or pull request. Avoid bare numbers and another machine's `localhost` links. Leave out the session, machine and folder: the Inbox already shows them.

## Sign-off

Use the Inbox's own reviews. Open a browser review only if the reader asks or the Inbox can't show it.

| What needs sign-off | How |
| --- | --- |
| A change in a Git repository | A guided review per repository; its message says what Approve does |
| A plan before building | The plan card, with the full plan attached; Start sets the checklist |
| A document | The file attached for approval, with Approve and Send feedback |
| A change to a live system | A guided review of the change's patch; Approve applies it |
| Explaining code that isn't changing | A walkthrough guide, with no verdict |

For a Git change, say exactly what **Approve** will do:

| Where the change sits | Approve |
| --- | --- |
| A branch other than main with no pull request yet | Commits and pushes |
| The main branch, or a branch with an open pull request | Commits and pushes, unless the one box under the guide, "Commit only, don't push", is ticked |
| A repository whose own rules set what approval does | What those rules say |
| A release, or anything outside the repository | Nothing: it gets its own question |

## References

- [Plannotator](https://github.com/backnotprop/plannotator)
- [GitHub: Basic writing and formatting syntax](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)
