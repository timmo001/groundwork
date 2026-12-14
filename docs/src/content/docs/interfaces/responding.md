---
title: Responding
description: How a press answers at once, how loading shows, and why one press does one thing.
---

## Respond first

A press shows its result in the same frame: the fold opens and the chevron turns. The work it starts, such as a request, marking something read or drawing heavy content, waits until after that frame. A write shows at once and rolls back if it fails.

Every press shows something at once: its result, or that it's on its way. Under a tenth of a second feels instant and needs nothing more; anything longer shows it's waiting. Every Groundwork control shows it's pressed within `--gw-motion-instant` (75ms), a tint and, on a button, a slight shrink, so the press is seen before the action answers.

- **Pending, for an action that waits on a device or a server and can be pressed again**, such as moving a camera a step. The control gently pulses until the answer comes, and keeps taking presses, each one counted, until the last has answered. Under reduced motion the pulse is a steady dim. `gw-button`'s `pending` attribute draws it, and `button.waitFor(request)` sets it until every press has answered.
- **Loading, for an action that mustn't run twice**, such as saving or signing in. The button shows a ring and takes no more presses until it's done, as `gw-button`'s `loading` does.
- **A result that takes longer than a few seconds** shows its progress where it was asked for, and the person can go on with other things meanwhile.

## Loading

- A skeleton shaped like the content, for each part rather than the whole page, so nothing jumps when the data arrives.
- A refresh keeps the last data on screen.
- A spinner is only for an action in progress, never for content.

## One press, one thing

A press does what it's on, and only that.

- A press that closes an overlay, such as one outside a popover, never also presses what's under it. Groundwork's popups lay a [scrim](/components/overlays#clicks-outside) that takes it.
- Pressing the button that opened a popover closes it, rather than closing it and opening it again. The scrim takes that press, so it does. A key that opens it, such as `?`, calls `popover.toggle(button)`.
- A tap that ends a swipe presses nothing, as [Touch](/interfaces/touch) sets out.
- A press on a control inside something pressable, such as a button on a tile, does the control's thing and never the tile's too.

## Modes

A mode changes what a drag or a key does, such as Move, where a drag on a camera's picture steers it rather than panning. A mode no one notices is one that surprises them, so:

- **Turned on by a labeled control on what it acts on**, never by a gesture or a hidden key alone.
- **Named in text while it's on**, beside its controls, with a clear Done that turns it off. Esc turns it off too.
- **Its controls sit off the content**, beside or under it, never over the picture they steer.
- **Settings that rarely change go in a settings sheet**, not among the mode's controls.

## References

- Nielsen Norman Group: [Response times: the 3 important limits](https://www.nngroup.com/articles/response-times-3-important-limits/), [Modes in user interfaces](https://www.nngroup.com/articles/modes/)
- MDN: [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using)
