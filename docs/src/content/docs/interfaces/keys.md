---
title: Keys
description: How a page's own keyboard shortcuts work without taking a key from anything that already uses it.
---

A page's own shortcuts, such as `k` to play or the arrows to step, never take a key from something that already uses it:

- **Typing.** Nothing fires while a field, a text area or anything editable has the focus.
- **Controls that own their keys.** The arrows stay with a toggle, a slider, a list or a menu that has the focus, and Space and Enter with a button.
- **Overlays.** While a popover, a sheet or a dialog is open, its keys are its own, and the page's shortcuts wait until it closes.
- **Esc closes only the topmost overlay**, one at a time, then ends a mode.
- **Modifier keys** (Ctrl, Cmd, Alt) belong to the browser and the system, unless a shortcut is written with one.
- **Single keys belong to a region.** A shortcut that's one letter, number or symbol, such as `k` or `?`, works only while the focus is in what it acts on, such as the player, since speech input types letters and would set them off anywhere else. Give the region `tabindex="0"`, so a click or Tab into it gives it the focus. An app whose one-letter shortcuts work page-wide instead gives people a setting that turns them off.

`?` opens the page's help where there are shortcuts, as [Help](/interfaces/help) sets out.

`shortcutKey(event, { within, singleKeys })` from `@timmo001/groundwork-ui` follows these rules: it gives the shortcut a key press asks for, or `undefined` where the key belongs to something else. `within` is the region, and a key outside it counts for nothing; `singleKeys: false` is the setting's off.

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

## References

- WAI-ARIA Authoring Practices: [Developing a keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
- WCAG 2.2: [Character Key Shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html)
- GitHub: [Keyboard shortcuts](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts)
