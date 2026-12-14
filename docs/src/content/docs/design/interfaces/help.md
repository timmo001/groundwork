---
title: Help
description: Show the shortcuts and gestures available on a device, grouped by what they control.
search:
  keywords:
    - gw-key-list
    - keyboard shortcuts
    - touch gestures
    - kbd
    - touchQuery
    - noKeyboardQuery
    - question mark
---

On every page with [gestures](/design/interfaces/touch) or [shortcuts](/design/interfaces/keys), provide a [plain button](/components/button) labeled Help with a `?` icon. Both the button and the `?` key open help. Press either again to close it.

## Choose what to show

Group actions by what they control, such as the player, timeline or page. Use a [key list](/components/text-keys-and-codes#key-list) (`gw-key-list`) for each input type and mark up individual keys with `<kbd>`.

| Device | `input="touch"` gestures | `input="keys"` shortcuts |
| --- | --- | --- |
| Mouse or trackpad only | Hidden | Shown |
| Touch screen and a pointer that can hover, such as a laptop trackpad | Shown | Shown |
| Touch screen without a hovering pointer, such as a phone | Shown | Hidden |

## Match the key list in CSS

`touchQuery` and `noKeyboardQuery` from `@timmo001/groundwork-ui` use pointer capabilities to estimate which inputs are available. Apply the same tests to your own styles:

```css
/* The gestures, where any pointer is a finger (touchQuery) */
@media not (any-pointer: coarse) {
  .touch-only {
    display: none;
  }
}

/* The keys, unless a finger is the only way to point (noKeyboardQuery) */
@media (any-pointer: coarse) and (any-hover: none) {
  .keys-only {
    display: none;
  }
}
```
