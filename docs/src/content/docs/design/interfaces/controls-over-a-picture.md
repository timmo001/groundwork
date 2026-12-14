---
title: Controls over a picture
description: Overlay a player's controls in full screen or landscape, hide them after inactivity and keep captions above the bar.
search:
  keywords:
    - overlayControls
    - gw-control-bar
    - sidewaysQuery
    - auto hide
    - fullscreen
    - hideAfter
    - safe area
    - --gw-overlay-controls-height
    - --gw-overlay-controls-fill
    - --gw-overlay-controls-background
---

Use `overlayControls` to put a player's controls over the bottom of the picture in [full screen](/components/overlays#full-screen) or on a [phone on its side](/design/foundations/layout#a-phone-on-its-side). At other sizes, keep them below the picture.

## Connect the player

Pass the bar and the stage it sits over. Use `stays` to keep controls visible during a pause and `ignore` to leave drags to a [zoomed picture](/design/interfaces/zooming-a-picture).

```ts
import { overlayControls } from "@timmo001/groundwork-ui";

overlayControls(controls, {
  stage: player,
  fullscreen: player,
  stays: () => video.paused,
  pressable: ".tile",
  ignore: "[data-movable]",
});
```

Call the function returned by `overlayControls(bar, options?)` to stop listening and restore the bar.

| Option | What it does |
| --- | --- |
| `stage` | What the controls sit over. Defaults to the bar's parent |
| `fullscreen` | Request full screen for this element when the phone turns sideways. If the request succeeds, turning upright exits full screen. Browsers may require a tap. Omit this option to leave full screen to the app's button. |
| `hideAfter` | How long the controls stay after the last touch, in milliseconds (`3000`) |
| `stays` | Whether they should stay anyway, such as while paused. They always stay while a menu or popover in them is open, or a control bar's other rows are |
| `pressable` | A selector for more that a press does something on, such as a tile, added to `overlayPressables` |
| `ignore` | A selector for what a drag already moves, where a swipe never starts |
| `handleLabel` | The handle's name (`Show the controls`) |
| `always` | Keeps the controls over the picture at every size, for a picture with nothing around it, such as a dashboard card's (`false`) |

The helper checks `sidewaysQuery` and detects full screen even inside shadow roots, such as a player in a dashboard card. Keep any overlays the player opens inside the element that goes full screen.

## Show and hide the bar

After 3 seconds of inactivity the bar slides off the bottom edge and a handle rises at the bottom center. An overlaid [control bar](/components/control-bar) gets `expandable`: it shows the first row and a tab that expands the other rows into view. The tab and handle both measure at least 64 by 44px at a 16px root font.

| Input | Result |
| --- | --- |
| Tap empty space on the picture, moving less than 10px | Toggle the bar without pressing anything underneath. |
| Press a button, slider, tile or camera control | Activate only that control. Its press doesn't toggle the bar. |
| Press the handle, [swipe up with one finger](/design/interfaces/touch), press a key or move the mouse | Show the bar. |
| Pull down | The bar follows the finger. On release, [drag speed and distance](/design/foundations/motion#drags) determine whether it closes or springs back. |

Only controls inside the stage count when checking a tap. The stage and its ancestors can still take focus, for example with `tabindex="0"` for [single-key shortcuts](/design/interfaces/keys).

## Style the overlay

The stage gets `data-overlay` and the bar gets `data-over` while the controls sit over the picture. The hidden bar also gets `data-hidden`.

| Property | What it sets |
| --- | --- |
| `--gw-overlay-controls-background` | Translucent background of the bar and its handle, a [`gw-button`](/components/button) with class `gw-overlay-handle` |
| `--gw-overlay-controls-fill` | The bar's `--gw-color-surface-lower`, used by [segmented tracks](/components/segmented-control), [selects](/components/select) and [control groups](/components/control-group). Defaults to `--gw-color-surface-low` at 45% opacity. |
| `--gw-overlay-controls-height` | Visible height on the stage, following a drag. `0px` when hidden or below the picture. |

[Menus, popovers, sheets and dialogs](/components/overlays) keep solid surfaces and field fills. A [help](/design/interfaces/help) popover opened by a swipe still takes presses and scrolls even when the hidden bar lets them through to the picture.

Keep controls out of rounded corners and clear of a camera cutout. The bar and handle apply `--gw-safe-inline` (at least `1.5rem` or the wider safe area) and `--gw-safe-bottom` themselves. Apply the same safe margins to anything pressable in the picture:

```css
[data-overlay] > .picture {
  padding-inline: var(--gw-safe-inline);
}
```

## Text over media

Keep the picture clear. Put a name or caption in a corner on a dark band. Below 200px wide, use a container query on the tile to switch to a one-line chip that fades with the controls. If the name must stay visible, put it beside or below the picture.

Text along the bottom of a picture, such as a note on a recording, sits just above the controls while they're over it, and moves down when they go:

```css
.note {
  inset-block-end: var(--gw-overlay-controls-height, 0px);
  transition: inset-block-end var(--gw-motion-normal)
    var(--gw-motion-easing-enter);
}
```

## References

- Apple Human Interface Guidelines: [Playing video](https://developer.apple.com/design/human-interface-guidelines/playing-video)
