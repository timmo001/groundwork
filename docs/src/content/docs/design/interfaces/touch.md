---
title: Touch
description: Map swipes, pinches and double taps to player actions without stealing a drag or triggering an extra click.
search:
  keywords:
    - onSwipe
    - swipeOf
    - touch-action
    - pan-y
    - gesture recognition
    - pinch to zoom
    - double tap
    - pointercancel
---

Use these gestures on a surface that fills the view, such as a player's picture or a photo. Leave scrolling pages alone. Omit gestures the app doesn't need rather than assigning them a different action.

| Gesture | Action |
| --- | --- |
| One finger up or down | Show or hide [controls over the picture](/design/interfaces/controls-over-a-picture) in full screen or on a sideways phone |
| One finger left or right | Go to the next or previous item, or seek |
| Two fingers left or right | Move by a larger step, such as a day or chapter |
| Three fingers up or down | Open or close [Help](/design/interfaces/help) |
| Pinch | [Zoom](/design/interfaces/zooming-a-picture) in or out |
| Double tap | Focus on one item, such as showing one camera alone |

Left goes forward: the finger pulls the next item in from the right.

A long press, a finger held still for half a second, opens a [context menu](/components/context-menu), as a right-click does with a mouse: an item's actions, or a button's variants. Use it only for that. Nothing shows that a long press does anything, so give every action on an item a visible way in too. A [split button](/components/context-menu#split-buttons) is the exception: it says so in its tooltip and Help instead of with an arrow.

## Recognize a swipe

Use `onSwipe(element, listener, options?)` from `@timmo001/groundwork-ui` for swipes. It reports the finger count and direction. A recognized swipe doesn't also click, and a touch canceled by the browser, such as for scrolling, doesn't count.

Set `touch-action: none` on the surface so the browser doesn't scroll or zoom underneath a gesture. Use `pan-y` if the page should still scroll vertically through it.

```ts
import { onSwipe } from "@timmo001/groundwork-ui";

onSwipe(
  stage,
  ({ fingers, direction }) => {
    if (fingers === 1 && direction === "left") next();
    if (fingers === 1 && direction === "right") previous();
    if (fingers === 3 && direction === "up") help.show();
    if (fingers === 3 && direction === "down") help.close();
  },
  { ignore: "[data-movable], gw-range, gw-popover" },
);
```

Listeners on the same element share a recognizer, so the controls and the page can listen separately. Call the function returned by `onSwipe` to stop listening.

## Separate swipes from drags and pinches

For a swipe, move all fingers together. The recognizer uses their average movement along one axis, which must exceed twice the movement across it.

| Option | When a touch counts |
| --- | --- |
| `distance` | Average travel on the main axis reaches at least 48px by default. |
| `pinch` | The first two fingers spread or close by no more than 40px by default. A pinch isn't a swipe. |
| `ignore` | No finger starts on or inside a matching element. Exclude zoomed pictures, [camera steering](/design/interfaces/steering), sliders, popovers and other controls that handle their own drags. |

If the app already tracks fingers, pass them to `swipeOf(fingers, options?)` with the same `distance` and `pinch` thresholds.

## References

- WCAG 2.2: [Pointer Cancellation](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html)
- Apple Human Interface Guidelines: [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)
