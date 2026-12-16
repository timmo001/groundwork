---
title: Visuals
description: Choose a diagram, screenshot, mockup or working prototype for a Plannotator Inbox thread.
search:
  keywords:
    - picture choices
    - screenshots
    - before and after
    - Prototype
    - Mermaid
    - gw-compare
    - gw-diagram
    - gw-frame
    - groundwork-pages new mockup
---

Use a visual when it explains a change faster than words, especially while the reader is deciding. Put it beside the choice or explanation in the [Inbox message](/workflow/presenting/messages).

## Choose a visual [#when-to-use-one]

| Moment | Visual |
| --- | --- |
| Planning a change | An overview [diagram](#diagrams) in the plan card's details or the attached [page](/workflow/presenting/pages) |
| Choosing between designs or flows | A picture choice or a [prototype](#prototypes) for each option |
| Changing something the reader sees | `Before:` and `After:` in the question or a [`gw-compare`](/components/reports-and-plans#compare) mockup |
| Explaining a change or finding | A diagram in the review chapter that describes the flow or on the attached page |
| Showing motion, a multi-step flow or a timed A/B | A short [video](/workflow/presenting/videos) instead of a wall of screenshots |
| Reporting progress | Use the checklist alone. |

## Diagrams

Start with an overview of **six boxes or fewer**. Give each detailed part its own diagram in a fold below the overview, a guided review chapter or the attached page.

The Inbox draws a fenced `mermaid` block directly. On a page, use [`gw-diagram`](/components/diagram) with Mermaid source for reports and explainers or nodes and edges for a small overview.

## Mockups

Start with `groundwork-pages new mockup ./mockup`. Put the real [components](/components) inside a [`gw-frame`](/components/sections-dividers-and-frames#frame) and use `gw-compare` to show options or before and after side by side. [Build and check the file](/workflow/presenting/pages#the-command), then attach it to the message or use it as a prototype.

## Prototypes

Add a `Prototype:` line to let the reader try an option before choosing. Prefer an attached file because the reader can return to it after the session ends.

| Prototype | Where it opens | How long it works |
| --- | --- | --- |
| Attached HTML page | Any device that can open the Inbox | The Inbox keeps the version sent for the life of the thread. |
| `Prototype: http://localhost:<port>` | Any device that can reach the Inbox, through its proxy | Only while the app runs. Use a process manager so it outlives the session, then stop it once the question is answered. |
| HTTPS address | Directly in the reader's browser | While that device can reach the address |

## Pictures

Show screenshots and mockups inline where you describe them. For a picture choice, put each image inside its option. In a page built [with TypeScript](/workflow/presenting/pages#in-code), use `embed` so the picture stays visible after you clear the source folder.

## References

- [Plannotator](https://github.com/backnotprop/plannotator)
- [Mermaid](https://mermaid.js.org/)
