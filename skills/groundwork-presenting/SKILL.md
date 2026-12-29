---
name: groundwork-presenting
description: Present information in a Plannotator Inbox thread to Groundwork's standard, with the outcome first, a colored box only for done or problems, folds for detail, a template for each kind of message, one question open at a time, a walkthrough with the real diff for a change that landed, and a guided review, where Approve does what its message says, for a change that waits for a verdict. Use whenever writing or reviewing an Inbox message, report, question, read-back, plan card, walkthrough or guided review, picking up a thread another session started, or choosing how to show a finding or change.
---

# Presenting information

Every message in an Inbox thread follows one shape, so the reader always knows where the outcome is, what needs them and where the detail lives. It uses what the Inbox draws (its cards, folds, tables and diagrams) with the same parts and tones as a Groundwork page. The full standard is the [Messages](https://groundwork.timmo.dev/workflow/presenting/messages) page; read it through the `docs-groundwork` MCP server (`get_page`) when something here isn't enough.

## The parts, in order

1. The outcome: the first line, plain words, no label.
2. One box at most, only for done (`:::success`) or a problem (`:::warning`, `:::danger`).
3. A table or short list, when it shows the picture faster.
4. Folds (`<details><summary>…</summary>`) for the recap, evidence and checks. The recap of the request is always folded.
5. Attachments for the whole thing, such as a Groundwork page made with `groundwork-pages`.
6. A card, last, when something waits on the reader.

No bold label in front of every line: order carries the structure. Never repeat what the Inbox already shows under each message: the project, the machine and folder, the agent and session, the time, the thread's pull requests and its checklist.

## Templates

`references/messages.md` has each kind filled in, with when to send it: opener, landed, blocker, picked up, report, a change that landed, a change for review, wrap-up. Progress goes on the thread's checklist, not in messages.

## Questions

`references/questions.md` has the forms: decision, read-back, before and after, picture choice, the plan card and the box under a guided review.

- One question open at a time, and nothing else posted to the thread while it's open.
- Choices in their natural order, with `Recommended:` and `Why:` lines; a `Stakes:` line on anything that holds up work.
- An answer that thinks out loud gets a read-back, restating the whole design so far, not only the last answer.
- A card can't start ticked: make the wanted outcome the default and the box its opposite.

## Pointing and visuals

A proposal points at what it means: it links to the detail, marks the pick where the option is shown, and shows a picture. `references/visuals.md` covers when a picture, mockup, prototype or diagram helps, and how each reaches the thread. Diagrams start as an overview of six boxes or fewer, with drill-downs below.

## Threads across sessions

- Name a thread `<repository or area>: <the work>`; the same name finds it later.
- Taking over a thread: read it first, then one sentence, "Picked up from the earlier session.", and where things stand.
- An agent working for a coordinator that owns the thread posts nothing in it, questions included: it reports to the coordinator.
- Every message names its thing: no "this", "the above" or "see chat".
- Full links only: `owner/repo#123` or an address, never a bare `#123` or another machine's `localhost`.

## Showing a change

The reader's own instructions say whether a change waits for their verdict. One that does gets a guided review (Sign-off). Without any instructions, a change that has landed is shown as a walkthrough: a guide with its real diff and no verdict (`submit_guide` without `review`; "A change that landed" in `references/messages.md`).

## Sign-off

For what waits on the reader's yes.

| What needs sign-off | How |
| --- | --- |
| A change in a Git repository, when the reader's instructions ask for it | A guided review per repository, its message ending in what Approve does |
| A plan before building | The plan card, with the full plan attached |
| A document | The file attached for approval |
| A change to a live system | A guided review of the change's patch; Approve applies it |
| Code that isn't changing | A guide with `walkthrough: true`, with no verdict |

A browser review opens only when the reader asks, or when the Inbox can't show the review. What Approve does on a guided review:

| Where the change sits | Approve |
| --- | --- |
| A branch with no pull request yet | Commits and pushes |
| The main branch, or a branch with an open pull request | Commits and pushes, unless "Commit only, don't push" is ticked |
| A repository whose own rules set what approval does | What those rules say |
| A release, or anything outside the repository | Nothing: ask it as its own question |

When a review agent checks the change meanwhile, the box also offers "Don't review, I'm happy with it" (`references/questions.md`).
