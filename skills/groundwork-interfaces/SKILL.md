---
name: groundwork-interfaces
description: Build, lay out or review an app's screens or Omarchy panels on Groundwork so nothing gets in the way, everything can be pressed with a finger, one press does one thing and things travel rather than jump. Use when designing or changing a page, a bar of controls, an overlay, a player or a mode, when fitting a screen to a phone, when building, changing or reviewing an Omarchy or Quickshell panel, its QML or its bar widget, or when reviewing a UI on Groundwork. Not for changing Groundwork itself.
---

# Groundwork interfaces

The rules live in the docs, with their numbers and sources. Read each page fresh through the `docs-groundwork` MCP server (`get_page`), or the site, when you reach the item that needs it, rather than working from memory:

| Page | For |
| --- | --- |
| `/principles` (Interfaces) | The goals every item below serves |
| `/design/foundations/spacing` (Touch targets) | Hit areas and the gap between them |
| `/design/foundations/layout` | Grouping, the fewest rows, thresholds, a phone on its side, media fit, filling the window |
| `/design/foundations/motion` | Durations, easing, reduced motion, moving things across the view, pages and tabs |
| `/design/interfaces/content` | View state, unsaved changes, folds, long content, refreshing, text |
| `/design/interfaces/responding` | Respond first, loading, one press one thing, context menus, modes |
| `/design/interfaces/keys`, `/design/interfaces/touch`, `/design/interfaces/help` | Shortcuts, gestures, and the help that lists them |
| `/design/interfaces/controls-over-a-picture`, `/design/interfaces/zooming-a-picture`, `/design/interfaces/steering` | Players and pictures |
| `/platforms/desktop/panels` (Interface rules in a panel, Omarchy's own pieces) | Omarchy and Quickshell panels and their bar widgets, in QML |
| `/platforms/phones/widgets` | Android home screen widgets: the parts, every state, setup, sizes and their checklist |
| `/systems/behavior/pairing` | Connecting a phone or another device: showing and entering a code, the device list, security |
| `/components/overlays` | Popover, sheet or dialog, and staying out of the way |
| `/components/context-menu` | Which areas open a menu of actions, and split buttons |
| `/components/<name>` | Each component's own page, with a demo for every way of using it |

Use Groundwork's elements and helpers wherever one does the job, as each already follows these rules. Write an app's own only where none fits, and follow the same page.

## Checklist

Go through it for each screen, at a desktop width, a phone upright and a phone on its side, with a mouse and with touch. For an Omarchy panel, use [In an Omarchy panel](#in-an-omarchy-panel) instead, as most items here name web elements.

1. **Nothing gets in the way.** What the person watches or reads has the most room. Controls sit beside or under it, except over a picture on a phone on its side or in full screen (`overlayControls()`, with `touch` where a tap should show and hide them as a phone's video player does). Overlays leave live content in view, with `live` on a popover or sheet over it.
2. **Grouped by what they act on.** Each group sits together, with a separator (`gw-divider`) or a bigger gap between groups, and controls for different things only share a row when there's no better place.
3. **Fewest rows.** A bar tightens in the page's order (labels, More, shrinking, two rows, the phone layout) and never wraps unevenly. `gw-control-bar` does it for a bar in start, middle and end groups, with `data-overflow` on what folds into More. `gw-app-bar` folds its `data-overflow` actions one at a time, into More or the app's own menu (`overflowMenu`).
4. **Touch targets.** Every control reaches `--gw-target-min` without growing its look, and no two hit areas overlap. Where controls sit too close for that, they or their gap grow on a touch screen only: `gw-row`'s gap does by itself, and an app's own tight toolbar takes `max(gap, --gw-target-min less the controls' height)`, not a hand-tuned number.
5. **Every press answers at once.** A result, pending for actions that wait on a device (`gw-button`'s `waitFor()`), or loading for ones that mustn't run twice.
6. **One press, one thing.** Closing an overlay presses nothing beneath it, the button that opened a popover closes it, and a control inside something pressable does only its own thing.
7. **Keys.** Shortcuts read through `shortcutKey()`, so they skip fields, controls that own their keys and open overlays. Esc closes the topmost overlay first. One-letter shortcuts work only while their region has the focus (`within`), or can be turned off. `?` and a Help button list the keys and gestures, each in a `gw-key-list` with `input="keys"` or `input="touch"`.
8. **Modes are obvious.** Turned on by a labeled control, named while on, with Done and Esc to leave, and their controls off the content.
9. **The right overlay.** Chosen by how much it holds, from the table on the overlays page.
10. **Motion travels.** Use the motion tokens, travel rather than jump, never animate a resize. Moves and resizes go through `withViewTransition()` with a name from `transitionName()` and a `view-transition-class` (`gw-travel`, `gw-from-*` for an edge, `gw-page` for page and tab content with a `gw-forward` or `gw-back` type), leaving the timing to those classes rather than one duration on every group. Arrivals come from their edge or anchor and leave the way they came, a quicker step; lists make room and close their gaps (`animateLayout()`, or `measureLayout()` around an element's own update); fades only for content arriving in place. Motion answers a person's action: what a resize or turning the device changes snaps. A second press never waits, a drag follows the finger and `dragCloses()` decides where it goes when let go, every press shows within `--gw-motion-instant`, and under reduced motion nothing moves but views still crossfade on `--gw-motion-fade`.
11. **Media and the window.** Pictures show all of themselves (`contain`) wherever the layout sets the shape and their edge may matter, a full view fills the window under the app bar (`fillWindow()`), and nothing that can be pressed sits in a phone's corners or cutout. Layout changes follow the shared media queries (`sheetQuery()`, `sidewaysQuery`, `labelsHiddenQuery`).
12. **Pairing.** A screen that connects another device shows the code with `gw-pairing` (the QR code of the link, the grouped code with Copy, a countdown, then the paired device by name), and the device that pairs has one field for a link or a code, read with `parsePairingInput`. Devices are listed with Remove, and nothing asks anyone to type an address or a password.
13. **Context menus.** Every clickable area with actions of its own (a row, card, chip, list item or tile) opens them with `gw-context-menu`, or the element's own `menu`, on right-click, a long press and the ContextMenu key or Shift+F10, and keeps a ⋮ or menu button too. A main action with variants is one split button with no arrow, with the menu named in its `title` and Help, and `aria-haspopup` and `aria-keyshortcuts` set.
14. **No meta-fluff.** Remove subtitles, captions and notes that repeat a clear label or narrate the view, such as counts, missing features or "Click to expand". Helper text stays only where something isn't obvious or could surprise someone, as "No meta-fluff" on `/design/interfaces/content` says.

## In an Omarchy panel

A panel, its popup and its bar widget follow "Interface rules in a panel" and "Omarchy's own pieces" on `/platforms/desktop/panels`. Read both before building or reviewing one, and build from the page's components, with one shared `PanelLook`. These items hold there, in QML:

- **Grouped (2).** One `PanelCard` for each thing acted on. A setting is a `SettingRow`, never a button among the actions, and settings that rarely change sit under a `SectionHeading` that folds and starts folded.
- **Touch targets (4).** Controls are at least `look.controlHeight` across.
- **Every press answers at once (5).** An action that runs a command shows `pending` on its `PanelButton` or `PanelRow` until the service reports the new state. A value that can be undone changes straight away.
- **One press, one thing (6).** A row's trailing button does only its own thing.
- **Keys (7).** The keyboard cursor reaches every control, headings that fold included, through `FilterablePanel`'s model. Each setting's entry is `adjustable: true`, and Left and Right change it through `adjustRequested`, switches included. Buttons, headings and settings are `navigation: true` in the model, or they filter out as someone types. Esc clears the filter, then closes. `KeyList` lists the keys.
- **Hover.** The cursor follows the pointer only when it really moves, never when a row slides under a still pointer as a section folds. `PanelRow` and `SettingRow` do it by themselves. Headings, header buttons and custom rows wired by hand go through `FilterablePanel`'s `hoverKey` or `pointerMovedTo`, never a tracker of the panel's own. `PanelButton`'s `hovered` gives no point to pass them, so take it from a `HoverHandler`, as `SettingRow` does.
- **Overlays (9).** `ConfirmDialog` before what can't be undone, and `PanelToolTip` for a name on hover.
- **Motion (10).** Durations go through `Style.duration(ms)`, and a resize never animates.
- **Context menus (13).** A row with actions of its own opens them on Menu and Shift+F10 through `menuRequested`, and on right-click, which the panel adds itself as `PanelRow` has none.
- **Look.** Every `ToggleSwitch` has `rounded: true`, and Omarchy's other controls take the radii the page gives, as they can be square otherwise. States use `StatusColors` and secondary text `look.muted`, with no color hard-coded.
- **No meta-fluff (14).** Headings, rows and buttons carry no text that only describes them.

Items 1 and 3 hold in spirit: what the panel is opened for comes first, in the fewest rows. Draw the panel with Groundwork's `mise run look:panel`, sending Left and Right to each setting with `--keys`, and look at the picture. It needs a machine with Omarchy and Quickshell; without one, report the panel as not seen.

## Reporting

Report each item that fails with the page and section it breaks. When a rule doesn't fit the app for a good reason, or Groundwork is missing a piece the app has to write itself, raise it as a Groundwork change following `groundwork-changes` rather than only working around it in the app.
