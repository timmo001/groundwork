---
title: Messages
description: The standard every agent message in a Plannotator Inbox thread follows, with the parts in order, the tones, a template for each kind, and the rules that keep threads clear across sessions.
---

A message is read cold, often on a phone, often by someone who wasn't watching the session that sent it. Every message follows the same shape, built from what the Inbox draws, with the same parts and tones as a Groundwork [page](/presenting/pages).

## The parts, in order

1. **The outcome.** The first line, in plain words, with no label in front of it.
2. **One box, at most.** Only when something landed or finished, or something is wrong. Its color says which.
3. **A table or a short list,** when it shows the picture faster than sentences.
4. **Folds** for anything read only when wanted: the recap of the request, evidence, checks, how it was found.
5. **Attachments** for the whole thing: a Groundwork page, a plan, a patch.
6. **A card, last,** when something waits on the reader: a question, a plan to start, an action only they can take.

Structure comes from that order, not from labels. A message never puts a bold label in front of every line.

## Tones

Messages use Groundwork's tones, drawn with the Inbox's own pieces:

| Groundwork | In the Inbox | When |
| --- | --- | --- |
| Success | A green box, `:::success` | Something landed or finished |
| Warning | An amber box, `:::warning` | A blocker or a risk |
| Danger | A red box, `:::danger` | Something broke |
| Info | No box: the plain first line | Everything else |
| Expansion | A fold, `<details>` with a `<summary>` | The recap, evidence, checks |
| Facts and tables | A Markdown table | Numbers, before and after, per-repository results |
| Diagram | A fenced `mermaid` block | A flow that's easier seen, overview first |
| Cards | The Inbox's question, plan, action and run cards, and the guided review | Anything the reader answers or presses |

A box takes paragraphs and lists, not tables. The word in small capitals at its top is the only title the message has.

## Templates

Each kind of message has one template. They're shown filled in.

### Opener

The first message of a thread, sent with its checklist.

```markdown
Moving the settings page onto the new layout. Steps are on the checklist.

<details>
<summary>Recap</summary>

You asked for the settings page on the new layout, keeping today's
shortcuts, with the old page gone once it's done.

</details>
```

The recap is always folded. When a job or another agent started the work, the recap says so.

### Landed

Something the reader asked for has happened: a commit, a push, a release, a check they asked for.

```markdown
:::success
Pushed to `main` as `3f2a1c0`. It deploys on the next release.
:::
```

Things that land together share one message.

### Blocker

```markdown
:::warning
The type check fails on `main` before this change, so it can't vouch for it.
:::

I'm carrying on with the rest, and the review will say which check didn't run.
```

A question follows only when the blocker really stops the work, as its own message.

### Report

Findings, a diagnosis or a review.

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

At most three things worth a look, as a short plain list, and none when nothing is. The full report is an attached [page](/presenting/pages).

### A change, for review

A change goes out as a guided review: chapters with the real diff beside them, line comments, Approve and Send feedback. Its message is a short report, ending in what Approve does.

```markdown
The settings page is on the new layout, and the old page is gone.

| Repository | Files | Lines |
| --- | --- | --- |
| app | 9 | +310 / -120 |

<details>
<summary>Checks</summary>

- Lint, types and tests pass
- Checked the page in both themes

</details>

Approve commits and pushes to `main`.
```

One guided review per repository, so each is approved on its own. See [Sign-off](#sign-off).

### Decision

The question comes last, as its own message: why one way over the other above it, then the card.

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

Then the thread is resolved.

## Questions

- One question open at a time. Every other message waits until it's answered, so the reader is never asked several things at once.
- Choices stay in their natural order, with a `Recommended:` line and a `Why:` line. The card marks the recommendation itself.
- A question that holds up work has a `Stakes:` line saying what it affects.
- A choice between looks shows each one: a picture choice for each option, or a `Prototype:` page to try. See [Visuals](/presenting/visuals).
- A question that proposes a change shows it, with `Where:`, `Before:` and `After:`.
- An answer that thinks out loud isn't a pick: it gets a read-back, a short proposal in the reader's words with "Yes, that's it" and "Close, but needs changes". A read-back restates the whole design so far, not only the last answer.
- A card can't start ticked: a ticked box means already decided. An option that should happen unless the reader says otherwise is the default, and the box is its opposite, such as "Commit only, don't push".

## Pointing

A proposal points at what it means. It links to the detail it draws on, marks the option it picks where that option is shown, and shows a picture, the way a screenshot does. A summary that only restates what's above it doesn't count.

## Threads across sessions

Several sessions, machines and agents write to one Inbox, and a session can pick up a thread another started. The Inbox already shows which session, machine and folder sent each message, so a message never repeats that.

- A thread's name is `<repository or area>: <the work>`, such as `app: settings layout`. The same name finds the same thread later.
- A session taking over starts with one sentence: "Picked up from the earlier session. The guided review is still waiting on you."
- Every message names its thing. No "this", "the above", "as I said" or "see chat": a card is often read alone.
- Links are full: `owner/repo#123` or the address, never a bare `#123`, and never a `localhost` address from another machine.

## Sign-off

The Inbox's own reviews come first. A review in a browser window opens only when the reader asks for one, or when the Inbox can't show the review.

| What needs sign-off | How |
| --- | --- |
| A change in a Git repository | A guided review per repository; its message says what Approve does |
| A plan before building | The plan card, with the full plan attached; Start sets the checklist |
| A document | The file attached for approval, with Approve and Send feedback |
| A change to a live system | A guided review of the change's patch; Approve applies it |
| Explaining code that isn't changing | A walkthrough guide, with no verdict |

What Approve on a guided review does depends on where the change sits:

| Where the change sits | Approve |
| --- | --- |
| A branch with no pull request yet | Commits and pushes |
| The main branch, or a branch with an open pull request | Commits and pushes, unless the one box under the guide, "Commit only, don't push", is ticked |
| A repository whose own rules set what approval does | What those rules say |
| A release, or anything outside the repository | Nothing: it gets its own question |

## References

- [Plannotator](https://github.com/backnotprop/plannotator): the Inbox, its cards and guided reviews
- [GitHub: Basic writing and formatting syntax](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)
