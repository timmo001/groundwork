---
title: Keys
description: Scope keyboard shortcuts to a focused region and leave typing, controls and overlays in charge of their own keys.
search:
  keywords:
    - shortcutKey
    - keyboard shortcuts
    - singleKeys
    - within
    - tabindex
    - keydown
    - Escape
    - speech input
---

Use `shortcutKey` from `@timmo001/groundwork-ui` to handle shortcuts such as `k` to play, arrow keys to step or `?` to open [Help](/design/interfaces/help). It returns `undefined` when a key belongs to something else.

## Limit shortcuts to a region

Give the region `tabindex="0"` so a click or Tab can focus it. Pass it as `within` and call `preventDefault()` only for keys you handle.

```ts
import { shortcutKey } from "@timmo001/groundwork-ui";

player.tabIndex = 0;

player.addEventListener("keydown", (event) => {
  const key = shortcutKey(event, { within: player });

  if (key === "k") togglePlay();
  else if (key === "?") help.toggle(helpButton);
  else return;

  event.preventDefault();
});
```

A single letter, number or symbol can fire accidentally during speech input.[^speech-input] Keep shortcuts such as `k` and `?` inside the region they control. If they work page-wide, offer a setting that passes `singleKeys: false` to turn them off.

## Which keys to leave alone

| Context | Keys to leave alone |
| --- | --- |
| A field, text area, editable content or text composition | All shortcuts |
| Anything | The ContextMenu key and Shift+F10, which open the focused element's [context menu](/components/context-menu), or the browser's own. `shortcutKey` ignores both. |
| A focused [segmented control](/components/segmented-control), [slider](/components/settings-controls#range), [option list](/components/option-list) or [menu](/components/menu-button) | Arrow keys |
| A focused [button](/components/button) or link | Space and Enter |
| An open [popover, sheet or dialog](/components/overlays) | Pause page shortcuts until it closes. `shortcutKey` ignores events from inside the overlay. |
| Browser and system shortcuts | `shortcutKey` ignores Ctrl, Cmd and Alt combinations. Handle a deliberate modified shortcut separately. |

Esc closes only the topmost overlay. Once all overlays are closed, Esc ends the active [mode](/design/interfaces/responding#modes).

## References

- WAI-ARIA Authoring Practices: [Developing a keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
- GitHub: [Keyboard shortcuts](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts)

[^speech-input]: W3C, [Understanding Character Key Shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html), WCAG 2.2: speech input can set off single-key shortcuts, so people must be able to turn them off or remap them, or they work only while their control has the focus.
