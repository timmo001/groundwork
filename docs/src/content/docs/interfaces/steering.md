---
title: Steering
description: How dragging a picture, the arrow keys or a pad moves something such as a camera.
---

Something that moves, such as a camera, steers by dragging its picture in a Move [mode](/interfaces/responding#modes): it turns the way the drag goes, faster the further it's dragged, and stops when it's let go. A line from where it was pressed to the pointer shows the way. The arrow keys steer while they're held, together for a diagonal, and the arrows on a pad do the same while pressed.

- **Still near the start.** Within 6% of full speed nothing moves, so a tap or a wobble doesn't turn it. Full speed is 40% of the picture away, and it's slow at first, for small moves on a long lens.
- **Nothing keeps turning by itself.** Letting go, leaving the window or hiding the page stops it.
- **Something that turns one way at a time** goes whichever way the drag has gone further.

`steerDrag(surface, options)` from `@timmo001/groundwork-ui` does this. `onSteer` hears a pan and a tilt, each from -1 to 1, when they change, at most every `every` milliseconds (`200`), and again every `keepAlive` milliseconds for something that stops unless it's told again. `onStop` hears it stop, and `onLine` the line to draw. `active` says when it steers, such as while Move is on. Pass held arrow keys to its `key`, which says whether it took one. `steerDirection(pan, tilt)` gives the one way to go, and `steerSpeed` a drag's speed along one axis:

```ts
import { steerDirection, steerDrag } from "@timmo001/groundwork-ui";

const steering = steerDrag(stage, {
  active: () => moving,
  ignore: "gw-button, .pad",
  onSteer: (pan, tilt) => camera.move(steerDirection(pan, tilt)),
  onStop: () => camera.stop(),
  onLine: (line) => drawLine(line),
});

stage.addEventListener("keydown", (event) => {
  if (!event.repeat && steering.key(event.key, true)) event.preventDefault();
});
stage.addEventListener("keyup", (event) => steering.key(event.key, false));
```
