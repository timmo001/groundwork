---
title: Visuals
description: When a picture, mockup, prototype or diagram explains a change better than words, and how each one reaches a Plannotator Inbox thread.
---

Words carry most of a message. A visual earns its place when it explains something faster than words can, most of all while something is still being decided.

## When to use one

| Moment | Visual |
| --- | --- |
| Planning a change | A diagram of the whole, overview first, in the plan card's detail or the attached plan page |
| Choosing between looks or flows | A picture choice for each option, or a `Prototype:` page to try for each |
| Proposing a change to something a person sees | A before and after, in the question's `Before:` and `After:`, or a `gw-compare` mockup |
| Explaining a finished change or a finding | A diagram on the chapter that's a flow, or in the attached page |
| Progress updates | None: the checklist says it |

## Diagrams

Start high level and drill down. The first diagram a reader sees is an overview of six boxes or fewer. Detail goes in a fold under it, in a guided review's chapter, or in the attached page, each with its own diagram. In a message, a fenced `mermaid` block draws natively. In a page, `gw-diagram` takes Mermaid source, the better choice for reports and explainers, or nodes and edges for a small overview.

## Mockups

A mockup is a page of Groundwork's components: `gw-frame` around the screen, `gw-compare` for before and after or for options side by side, and the real elements inside. `groundwork-pages new mockup` starts one. Build it into one file and attach it, or put it on a question's `Prototype:` line.

## Prototypes

A prototype is something the reader uses before picking.

- **An attached page** is stored with the message as it was sent, so it opens wherever the Inbox opens, on any device, for as long as the thread lasts. Prefer it.
- **A running app** goes on a `Prototype: http://localhost:<port>` line. The Inbox shows it through its own proxy, so it opens from any device that reaches the Inbox, but only while the app keeps running. Run it under a process manager, so it outlives the session that started it, and stop it once the question is answered.
- **An https address** loads straight in the reader's browser, so it opens only where that address is reachable.

## Pictures

Screenshots and mockups go in the message where it talks about them, not only as attachments. A choice between looks puts each look inside its option, as a picture choice. A picture shown in a page is embedded with `embed`, so it survives its folder being cleared.

## References

- [Plannotator](https://github.com/backnotprop/plannotator): picture choices, prototypes and the Inbox's live proxy
- [Mermaid](https://mermaid.js.org/)
