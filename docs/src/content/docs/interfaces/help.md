---
title: Help
description: The button and key that list a page's gestures and shortcuts, each only where it applies.
---

Every page with gestures or shortcuts has help: a plain button with a `?` icon, labeled Help, and the `?` key. Pressing either again closes it. It lists the gestures where there's a touch screen and the keys where there's likely a keyboard, in sections by what they act on, such as the player, the timeline and the page, with each key drawn as a key (`<kbd>`). A laptop with a touch screen shows both; a phone shows only the gestures.

A [key list](/components/other-display#key-list) lays the list out, with `input="touch"` or `input="keys"` to show it only where it applies. `touchQuery` and `noKeyboardQuery` from `@timmo001/groundwork-ui` are the same tests as media queries, for an app's own styles:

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
