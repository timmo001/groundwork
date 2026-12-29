# Question forms

Every question comes last, as its own message: one or two sentences on why one way over the other, then the card. One question open at a time. Choices keep their natural order; the `Recommended:` line marks the pick, and the card shows it.

## Decision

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

`:::question-multi` lets the reader pick several; `:::question-text` takes free text. `Stopped:` replaces `Holds up:` only when nothing else can move. Indented `Pros:` and `Cons:` under each choice draw a trade-offs table; give them for every choice or none.

## Read-back

When an answer thinks out loud, asks something back or says "close, but". Restate the whole design so far as a short proposal, in the reader's words.

```markdown
:::question
Is that right?

Details: what changes
- Lost edits stay on the device for 30 days.
- Settings lists them, with a way to bring one back.

- [ ] Yes, that's it
- [ ] Close, but needs changes
:::
```

A yes settles that read-back only. Notes on a yes are amendments to fold in, not new questions.

## Before and after

When a question proposes a change the reader would see:

```markdown
:::question
New words for the line above a changed file?

Where: the line above a file opened from a thread
Before: Changed since it was sent. [Open the version it sent](#)

- [ ] Say when
    After: Changed since it was sent at 5:40 PM. [Open the version it sent](#)
- [ ] Leave it

Recommended: Say when
Why: the time says how stale the sent version is.
:::
```

## Picture choice

When the choice is between looks: each option carries its own picture, and the words above the card stay to a sentence or two. Work that doesn't depend on the answer carries on meanwhile.

```markdown
:::question
Which layout for the settings page?

- [ ] Single column - ![One column of cards](/path/single.png) the simplest on a phone
- [ ] Two columns - ![Cards in two columns](/path/two.png) more at once on a wide screen
    Prototype: two-columns.html

Recommended: Single column
Why: most visits are from a phone.
:::
```

A `Prototype:` line takes an attached HTML file, an https address, or `http://localhost:<port>` of an app that's running; see `visuals.md`. Pictures in a hidden folder of the home directory don't show; keep them in a plain folder.

## The box under a guided review

On the main branch or a branch with an open pull request, the change's guided review gets one box, since a card can't start ticked:

```markdown
:::question-multi
Anything other than commit and push?

- [ ] Commit only, don't push
:::
```

Unticked, Approve commits and pushes. Before pushing, read the thread: a ticked box means commit only.

When a review agent checks the change while the guided review waits, the box also offers to skip it, and a branch with no pull request gets the box with only that choice:

```markdown
:::question-multi
Anything other than commit and push?

- [ ] Commit only, don't push
- [ ] Don't review, I'm happy with it
:::
```

## The plan card

When the reader asked to plan first, or to give the go-ahead before building:

```markdown
:::plan
Keep the edit that loses a sync conflict on the device for 30 days.
Goal: a lost edit can come back for a month.
Not doing: server-side storage.
Decision: Where it's kept
  - [x] On the device
  - [ ] On the server, which needs a retention policy
  Why: cheap, and no server change.
1. Keep the losing edit in a local table
2. Show kept edits in Settings
3. Clean up after 30 days
  Needs you: the wording in Settings
Full plan: plan.html
:::
```

Steps stay under 80 characters each, since they become the thread's checklist. A decision's note after its choice splits only on a long dash, so fold the trade-off into the choice's words or a `Why:` line instead.
