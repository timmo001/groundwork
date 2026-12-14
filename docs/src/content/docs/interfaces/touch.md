---
title: Touch
description: One set of gestures on a touch screen, so a swipe does the same thing in every app.
---

One set of gestures on a touch screen, so a swipe does the same thing in every app. They belong on a surface that fills the view, such as a player's picture or a photo, never on a page that scrolls.

| Gesture | Does |
| --- | --- |
| 1 finger up or down | Shows or hides the controls over the picture, in full screen or a phone on its side |
| 1 finger left or right | The next or previous item, or a seek |
| 2 fingers left or right | The next or previous larger step, such as a day or a chapter |
| 3 fingers up or down | Opens or closes the help |
| Pinch | Zooms in or out |
| Double tap | Focuses one item, such as showing one camera alone |

Left goes forward, as a finger pulls the next item in from the right. An app leaves out the gestures it has nothing for, and never gives one of these a different meaning.

The rules:

- **Never on what a drag already moves.** A zoomed picture, a camera being steered, a slider, a popover or the controls themselves take their own drags, so a touch that starts on one isn't a swipe.
- **Never also a click.** The tap that ends a swipe presses nothing, and a pinch or a touch the browser takes over, such as to scroll, is no gesture at all.
- **A swipe is a clear one.** At least 48px, along one axis twice as far as across it, with every finger moving the same way and two fingers spreading or closing no more than 40px.
- **The surface owns its touches.** Give it `touch-action: none`, or `pan-y` where the page still scrolls through it, so the browser doesn't scroll or zoom the page under a gesture.

`onSwipe(element, listener, options?)` in groundwork-ui recognizes them, with the rules above built in. Every listener on an element shares one recognizer, so the controls and the page can each listen to the same surface, and it returns a function that stops listening. `ignore` is a selector for what a drag already moves, and `distance` and `pinch` change the thresholds. `swipeOf(fingers, options?)` reads a swipe from fingers an app tracks itself.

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

## References

- WCAG 2.2: [Pointer Cancellation](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html)
- Apple Human Interface Guidelines: [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)
