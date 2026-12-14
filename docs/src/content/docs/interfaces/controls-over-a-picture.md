---
title: Controls over a picture
description: How a player's controls sit over its picture and hide, and how text over media stays clear of it.
---

In full screen, or on a phone on its side, a player's controls sit over its picture and slide down off the bottom edge once they've been left alone for 3 seconds while it plays, as a video player's do, while the handle rises in their place. They stay while it's paused, or while more of their rows are open: only the first row shows at first, and a tab at its edge opens the rest, which grow in rather than appear.

- **Only what does nothing else wakes them:** a tap where there's nothing to press (one that moved less than 10px), a 1 finger swipe up, a key, a mouse moving, or a handle at the bottom in the middle that shows while they're hidden, at least 64 by 44px so a finger finds it. The control bar's tab is the same size while it's over the picture.
- **Pulling them down moves them with the finger.** Let go past half way, or flung down faster than about 500px a second, they go on down; otherwise they spring back.
- **A press on a control does its own thing.** A button, a slider, a tile or a camera's own controls never wake or hide the bar, and their press is never swallowed. A tap that does toggle the bar presses nothing else. Only what's inside the stage counts as a control: the stage itself, and anything around it, can be focusable, such as with `tabindex="0"` for [single keys](/interfaces/keys), and a tap on the picture still wakes or hides the bar.
- **Keep clear of the screen's edges.** Everything that can be pressed stays out of a phone's rounded corners and the middle of its sides, where a punch hole or notch sits in landscape: an inline margin of `--gw-safe-inline`, at least `1.5rem` or the safe area where that's wider, and `--gw-safe-bottom` under the bar and the handle. [A phone on its side](/foundations/layout#a-phone-on-its-side) has the tokens and the viewport setting they need.
- **Turning a phone on its side** goes full screen, and turning it back upright leaves.

`overlayControls(bar, options?)` from `@timmo001/groundwork-ui` does all of this. It puts `bar` over the bottom of `stage` (its parent by default) while the phone is on its side (`sidewaysQuery`) or the player is in full screen, and under it otherwise. It marks the stage `data-overlay` and the bar `data-over`, and `data-hidden` while the bar is away, for an app's own styles. The stage also gets `--gw-overlay-controls-height`: the bar's visible height while it's over the picture and showing, following a finger pulling it down, and `0px` while it's hidden or under the picture. A [control bar](/components/control-bar) gets `expandable` while it's over the picture, so only its first row shows until its tab opens the rest. It returns a function that stops it and puts the bar back.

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

| Option | What it does |
| --- | --- |
| `stage` | What the controls sit over. Defaults to the bar's parent |
| `fullscreen` | What goes full screen when a phone turns on its side, and leaves it when it turns back. Leave it out to keep full screen to the app's own button. Browsers mostly allow full screen only from a tap, so turning may not be enough |
| `hideAfter` | How long the controls stay after the last touch, in milliseconds (`3000`) |
| `stays` | Whether they should stay anyway, such as while paused. They always stay while a menu or popover in them is open, or a control bar's other rows are |
| `pressable` | A selector for more that a press does something on, such as a tile, added to `overlayPressables` |
| `ignore` | A selector for what a drag already moves, where a swipe never starts |
| `handleLabel` | The handle's name (`Show the controls`) |
| `always` | Keeps the controls over the picture at every size, for a picture with nothing around it, such as a dashboard card's (`false`) |

Full screen counts wherever the player is, inside shadow roots included, such as a card on a dashboard that goes full screen itself.

The handle is a `gw-button` with the `gw-overlay-handle` class, and `--gw-overlay-controls-background` sets the bar's and the handle's see-through fill. The controls' own fills, such as a segmented control's track, a select or a control group, are see-through too while the bar is over the picture, so they don't sit on it as dark slabs: the bar sets `--gw-color-surface-lower` to `--gw-overlay-controls-fill`, 45% of `--gw-color-surface-low` by default. A menu, popover, sheet or dialog opened from the bar keeps its solid surface, and the fields in it their solid fill. One that opens while the bar is hidden, such as a help popover from a swipe, still takes presses and scrolls, though the hidden bar lets them through to the picture. In full screen, keep the overlays the player opens inside the element that goes full screen, as [Full screen](/components/overlays#full-screen) explains. The bar and the handle keep the safe margins themselves; the picture under them needs them too, where it has anything to press:

```css
[data-overlay] > .picture {
  padding-inline: var(--gw-safe-inline);
}
```

## Text over media

A name or a caption over a picture never hides it. On a large tile it sits in a corner, on a dark band that reads over any picture. On a tile too small for that, under 200px wide as a container query on the tile, it shrinks to a small chip on one line in the corner, and fades with the controls when they hide. The picture comes first; a name that matters goes beside or under it instead.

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
