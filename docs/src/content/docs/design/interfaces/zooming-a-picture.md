---
title: Zooming a picture
description: Zoom a photo or video around the pointer, pan within the edges and reset to the whole picture.
search:
  keywords:
    - zoomPicture
    - picturePlace
    - pinch to zoom
    - Ctrl wheel
    - pan
    - data-zoomed
    - data-movable
    - stepsAside
    - pictureTransform
---

Use `zoomPicture` to zoom around the point under the pointer so the detail there stays in place. Steps run from 100% to 800% in 25 percentage point increments, with an extra [fill](/design/foundations/layout#media-fills-its-box) step when the picture and its surface have different shapes.

| Input | Action |
| --- | --- |
| Ctrl and the wheel, or a trackpad pinch | Zoom by steps. A plain wheel scroll still scrolls the page. |
| [Two-finger pinch](/design/interfaces/touch) on the picture | Zoom continuously with the fingers. |
| Drag | Pan only where the picture exceeds its surface. Stop at the edges. The whole picture stays still. |
| Zoom buttons or `+` and `-` | Step in or out. Limit [shortcuts](/design/interfaces/keys) to the focused picture. |
| Press the zoom readout, such as `200%`, or press `0` | Return to the whole picture. |

## Connect a picture and its controls

Pass the elements that scale and move as `parts` and the picture's own dimensions as `size` so the helper can calculate the fill step. Save the view in `onChange`. Use `stepsAside` to give a drag, wheel or pinch to another action, such as [steering a camera](/design/interfaces/steering).

```ts
import { zoomPicture } from "@timmo001/groundwork-ui";

const zoom = zoomPicture(stage, {
  parts: () => [video],
  size: () => ({ width: video.videoWidth, height: video.videoHeight }),
  onChange: (view) => views.set(camera, view),
  stepsAside: (gesture) => gesture === "drag" && steering,
});

plus.addEventListener("click", () => zoom.step(1));
```

Wire buttons and keys to `step(1)`, `step(-1)`, `to(level)` or `whole()`. Read the current view with `view()`, restore one with `set(view)` and call `stop()` to stop listening.

## Style the surface

The surface gets `data-zoomed` when zoomed in and `data-movable` when there's room to pan.

```css
.stage {
  overflow: hidden;
  touch-action: pan-y;
}

.stage[data-zoomed] {
  touch-action: none;
}

.stage[data-movable] {
  cursor: grab;
}
```

If the app manages its own view, use the underlying helpers directly: `picturePlace`, `zoomPictureTo`, `zoomPictureStep`, `clampPicture` and `pictureTransform`.
