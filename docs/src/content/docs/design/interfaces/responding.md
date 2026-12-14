---
title: Responding
description: Choose pending or loading feedback, prevent accidental presses through overlays and make modes easy to leave.
search:
  keywords:
    - gw-button
    - waitFor
    - pending
    - loading
    - skeleton
    - spinner
    - optimistic update
    - scrim
    - click through
    - modes
---

Show the result of a press immediately, or show that work has started. Whether another press is safe determines which feedback to use.

## Respond first

| Action | Feedback | Another press |
| --- | --- | --- |
| Finishes in under a tenth of a second | Show the result. No extra indicator needed. | Acts on the new state |
| Waits for a device or server, such as moving a camera one step | [`pending`](/components/button#pending) pulses gently, or dims under [reduced motion](/design/foundations/motion#reduced-motion). | Count every press. `button.waitFor(request)` keeps `gw-button` pending until all requests settle. |
| Must run only once, such as saving or signing in | [`loading`](/components/button#loading) shows a ring. | Ignore until the action finishes. |

Groundwork controls show a press within `--gw-motion-instant` (75ms) with a tint and, on buttons, a slight shrink. Show local changes in the same frame: open the [fold](/design/interfaces/content#folds) and turn the chevron. Wait until after that frame to send a request, mark an item read or draw expensive content.

Show writes immediately and roll them back on failure. If an action takes more than a few seconds, show progress where it started and let people keep working elsewhere.

## Loading

Give each part of the page a [skeleton](/components/loading) shaped like its content to avoid a jump when the data arrives. On [refresh](/design/interfaces/content#refreshing), keep the previous data visible. Reserve a [spinner](/components/spinners-fades-and-empty-states#spinner) for an action in progress.

## One press, one thing

- A popup's [scrim](/components/overlays#clicks-outside) catches an outside press. It closes the popup without activating anything underneath.
- Pressing a [popover](/components/popover)'s opener again closes it. The scrim prevents an immediate reopen. For a [key](/design/interfaces/keys) such as `?`, call `popover.toggle(button)`.
- Lifting a finger after a [swipe](/design/interfaces/touch) presses nothing.
- Pressing a button on a tile activates only the button, never the tile.

## Modes

A mode changes what a drag or key does. In Move, for example, dragging the picture [steers the camera](/design/interfaces/steering) instead of [panning the picture](/design/interfaces/zooming-a-picture).

- Put a labeled control on the item to enter the mode. Never rely on a gesture or hidden shortcut alone.
- Show the mode's name beside its controls while active. Offer Done and Esc to leave.
- Keep controls beside or below the content, clear of the picture they steer.
- Put rarely changed settings in a [settings sheet](/components/sheet).

## References

- Nielsen Norman Group: [Response times: the 3 important limits](https://www.nngroup.com/articles/response-times-3-important-limits/), [Modes in user interfaces](https://www.nngroup.com/articles/modes/)
- MDN: [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using)
