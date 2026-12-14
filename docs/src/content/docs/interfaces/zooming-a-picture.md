---
title: Zooming a picture
description: How a picture zooms by steps, pinch, wheel and drag around the point under the pointer.
---

A picture, such as a camera's or a photo's, zooms 25% at a time up to 800%, around the point under the pointer so what's there stays there. Filling its surface is a step of its own when the picture's shape differs from the surface's.

- **Ctrl and the wheel, or a trackpad pinch,** step it in and out. A plain scroll still scrolls the page.
- **Two fingers pinch it,** following the fingers rather than stepping.
- **A drag moves a picture bigger than its surface,** never past its edges. A picture shown whole doesn't move.
- **Buttons and keys step it too:** a zoom readout, such as `200%`, that goes back to the whole picture, with `+`, `-` and `0` where the picture has the focus.
- **A gesture something else owns comes first,** such as a drag that steers a camera, so the zoom steps aside for it.

`zoomPicture(surface, options)` from `@timmo001/groundwork-ui` does all of this, and returns the zoom, with `step`, `to`, `whole`, `set` and `view` for the buttons and keys, and `stop`. `parts` are what scale and move, such as the video. `size` is the picture's own size, for filling a surface of another shape. `onChange` hears each new view, for the app to keep, and `stepsAside` says when a drag, the wheel or a pinch belongs to something else. The surface gets `data-zoomed` while it's zoomed in and `data-movable` while there's room to move it, for its styles:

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

The steps underneath, `picturePlace`, `zoomPictureTo`, `zoomPictureStep`, `clampPicture` and `pictureTransform`, are exported too, for an app that holds the view itself.
