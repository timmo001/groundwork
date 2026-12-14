---
title: Steering
description: Pan or tilt a camera with a drag, held arrow keys or a directional pad, and stop when the user lets go.
search:
  keywords:
    - steerDrag
    - steerDirection
    - steerSpeed
    - pan and tilt
    - PTZ
    - Move mode
    - deadZone
    - keepAlive
---

In [Move mode](/design/interfaces/responding#modes), drag the picture to turn the camera in the direction of the drag. Outside Move, leave the drag available to [pan a zoomed picture](/design/interfaces/zooming-a-picture).

| Input | Response |
| --- | --- |
| Drag | Draw a line from the starting point to the pointer. Start slowly for fine adjustments on a long lens, then turn faster as the drag extends. |
| Held [arrow keys](/design/interfaces/keys) or pad buttons | Keep moving while pressed. Combine two directions to move diagonally. |
| Release, loss of window focus or hidden page | Stop moving. |

## Connect the picture and arrow keys

Call `steerDrag(surface, options)` on the picture and set `touch-action: none` while steering. Pass key presses and releases to `steering.key()`. It returns whether it handled the key. For a camera that turns one way at a time, `steerDirection(pan, tilt)` picks the faster axis.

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

## Control speed and updates

`steerSpeed` converts distance along each axis to speed. Full speed starts at 40% of the surface width or height (`fullReach: 0.4`). The first 6% of that distance is a dead zone (`deadZone: 0.06`) so a tap or wobble doesn't turn the camera.

| Option | What it does |
| --- | --- |
| `active` | Allows steering while Move is on. |
| `ignore` | Excludes controls such as the pad from drag steering. |
| `onSteer` | Receives pan and tilt from -1 to 1. Right and down are positive. |
| `every` | Minimum interval between changed directions or speeds, in milliseconds. Defaults to `200`. |
| `keepAlive` | Repeat the command at this interval in milliseconds for devices that otherwise stop. Off by default. |
| `onLine` | Receives the line to draw, then `undefined` when the drag ends. |
| `onStop` | Tells the app to stop the camera after movement. |

Call `steering.halt()` when leaving Move and `steering.stop()` to halt and remove the helper's listeners.
