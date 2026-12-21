# Findings: what you looked into

One or two sentences on the question, what was read and when. Replace every line of this starter; keep the shape.

Every point carries a source link and a tag, so a reader can tell how far to trust it:

- `documented`: stated in the project's own documentation.
- `implemented`: what the code does, read from the code.
- `measured`: counted or timed, with the method in the source.
- `opinion`: a judgement, not a fact.

## Summary

- The answer to the question, in a sentence, with its tag (`documented`).
- The one thing that surprised you, or that changes what to do next (`implemented`).
- What isn't known yet, pointing at the gaps below (`opinion`).

## Stats

- Sources read: 3
- Open gaps: 2

## What was found

Short prose is fine before a table. A column headed Tag draws its cells as chips. A cell can be plain text or just a link, not text around a link.

| Part   | What it does                                | Source                                        | Tag           |
| ------ | ------------------------------------------- | --------------------------------------------- | ------------- |
| First  | One line on what it does and what it is for | [The first part](https://example.com/first)   | `documented`  |
| Second | One line on what it does and what it is for | [The second part](https://example.com/second) | `implemented` |

### One finding with its evidence

- **Name the finding** (`implemented`): what is true, in a sentence, then where it came from ([the source](https://example.com/source)).
- **Another finding** (`documented`): the same shape. Several tags join in one list: (`documented`, `opinion`).

## How it fits together

A diagram helps when the order matters. Mermaid fences become diagrams.

```mermaid
flowchart LR
  Request --> Check --> Result
```

## Gaps

1. **What wasn't measured**
   - _Gap_: what is missing, and why it matters.
   - _Smallest next check_: the cheapest way to close it.
2. **What wasn't read**
   - _Gap_: what was left out of scope.
   - _Smallest next check_: where to look first.

## Sources

### Documentation (`documented`)

- [The docs page](https://example.com/docs): what it covers.

### Code (`implemented`)

- [`src/check.ts`](https://example.com/src/check.ts): what it does.
