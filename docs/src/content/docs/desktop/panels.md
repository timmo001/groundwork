---
title: Omarchy panels
description: The shared QML components for Omarchy shell panels, in Groundwork's look and the Omarchy theme's colors, and how an app sets, extends and checks them.
---

Omarchy panels stay on QML, on Quickshell's types and the Omarchy shell's own `qs.Commons` and `qs.Ui`. Groundwork adds the pieces every panel needs, in `qml/`, drawn in Groundwork's look: a header with its icon on a tile, content grouped on rounded cards under sentence-case headings, rows split by thin lines, and pill-shaped buttons, chips and choices. The colors and font come from the Omarchy theme, so a panel matches the bar it opens from. They reach apps as copies through the [sync](/sync), and `templates/omarchy-panel` uses each one (`mise run demo:panel`).

Each takes properties with today's look as the default, so a panel changes them by setting a property, never by editing its copy. To add behavior, wrap the component in one of the app's own.

## PanelLook

The colors and shapes every piece draws with, worked out from the theme's `foreground`, `background` and `accent`: `muted` text, the `raised` surface of a card, the `line` between rows, the `hover` fill, the `cursorBorder`, the `controlBorder` of an outlined button, the `selectedFill` of a chosen option, and the `cardRadius`, `rowRadius`, `tileRadius` and `controlRadius`. A control is a pill unless `controlRadius` is 0 or more, and at least `controlHeight` tall.

A panel makes one and hands it to every piece as `look`, so it changes the whole panel in one place:

```qml
readonly property PanelLook look: PanelLook {
  foreground: root.contentForeground
  cardRadius: Style.space(8)
}

PanelCard {
  look: root.look
}
```

A piece without one makes its own from its `foreground`. Muted text is the foreground blended towards the background (`mutedBlend`, 0.38), rather than the theme's `muted`, which many themes keep too dim to read as text.

## Interface rules in a panel

The [interface rules](/behavior#interfaces) hold in a panel too. In QML:

| Rule | In a panel |
| --- | --- |
| Keys | Every control can be reached by the keyboard cursor. Rows, settings, headings that fold and buttons go in `FilterablePanel`'s model, flagged `navigation: true` when they shouldn't filter out. Left and Right change an `adjustable` setting. Esc clears the filter, then closes. |
| Respond first | An action that runs a command shows that it's waiting with `pending` on its `PanelButton` or `PanelRow` until the service reports the new state. A value that can be undone changes straight away. |
| Touch targets | Controls are at least `look.controlHeight` across, so a finger can hit them on a touch screen. |
| Motion | Durations go through `Style.duration(ms)`, so turning Omarchy's animations off stops them. A resize never animates. |
| Colors | A state uses `StatusColors`, secondary text `look.muted`. Nothing is hard-coded. |
| Grouping | One `PanelCard` for each thing acted on. Settings that rarely change go under a heading that folds and starts folded. |
| Hover | The cursor follows the pointer only when it really moves (`FilterablePanel.pointerMovedTo`), not when a row slides under a still pointer as a section opens. |

## Omarchy's own pieces

Use the Omarchy shell's piece where one does the job before writing a new one: `ToggleSwitch` (with `rounded: true`) for on and off, `PanelSlider` for a value along a range, `ConfirmDialog` for a question before something that can't be undone, `PanelToolTip` for a name on hover, and `KeyboardPanel`, `Panel` and `BarIconButton` for the popup and its bar button.

Omarchy's pieces take their corners from the Omarchy theme, square when it has no rounding, so in a panel give each the look's shape: `radius: look.rowRadius` on a `CursorSurface` row or a field, `radius: height / 2` on a `PanelActionButton` or a chip, and `rounded: true` on a `ToggleSwitch`. Every selectable thing in a panel is then rounded alike.

## FilterablePanel

A filtered list with a keyboard cursor over its rows. A panel hands it a `model` of entries (`key`, `primaryText`, `secondaryText`, `tertiaryText`, `section`) and reacts to its signals; it owns filtering and moving the cursor.

| Key | What it does |
| --- | --- |
| Typing, Backspace | Filters by the entries' text |
| Up, Down | Moves the cursor |
| Left, Right | `adjustRequested(entry, direction)` on an entry flagged `adjustable: true` |
| Enter | `activateRequested(entry, modifiers)` |
| Menu, Shift+F10 | `menuRequested(entry)` |
| Esc | Clears the filter, then `closeRequested()` |
| Tab, Shift+Tab | `tabRequested(direction)`, to switch panels |
| Backspace on an empty filter | `backRequested()` with `backOnEmptyFilter` |
| Ctrl+R | `refreshRequested()` |

Entries flagged `navigation: true`, such as a back button, a heading's button or a setting, stay in the cursor's path but never filter out, and the cursor starts on the first real row. `navigationModel` sets a cursor order other than the filtered rows', `bypassFilter` leaves filtering to the panel, `filterEnabled: false` turns typing off for a panel with nothing to filter, and `keyboardEnabled` turns the keys off while something else has them. `pointerMovedTo(globalPoint)` says whether the pointer really moved, and `hoverKey(key, globalPoint)` moves the cursor to a key when it did.

## PanelHeader

The panel's header: its icon on a tile (`iconComponent`), the `title`, a short description under it (`meta`), a status chip at the end (`detail`, colored by `detailTone` and tinted with `detailTinted`) and a control of the panel's own after it (`trailingControl`). With `backText` set, a back button comes first, named by its tooltip for the pointer and the keyboard cursor alike; `backIcon` sets its glyph.

## PanelCard

A group of content: a `SectionHeading` first, then its rows, settings or anything else, stacked close (`spacing`), as the rows draw the lines between them. It's flat, with the heading at full width and what's under it indented by `rowIndent`: each `PanelRow`, `SettingRow`, `EmptyState` and `KeyList` in it takes the indent through its `indent`, and a row of the panel's own can set the same. `raised: true` puts the group on a raised, rounded card instead, with nothing indented.

## SectionHeading

A group's heading, first in its card, in sentence case and bold, inside a rounded outline with a faint fill; `outlined: false` leaves a plain title, and `fill` and `outline` set the colors. It takes an optional `icon`, `detail` text at the end such as a count or what's chosen, a refresh button with `refreshable`, a collapse chevron with `collapsible` and `expanded`, and a `trailingControl`. `hasCursor` puts the keyboard cursor on its refresh button and `toggleHasCursor` on the heading itself. The refresh button is an icon, named by its tooltip: `refreshLabel` and `refreshingLabel`, which default to "Refresh" and "Refreshing" and the title, and it pulses while `refreshing`. `refreshIcon`, `expandedIcon` and `collapsedIcon` set the glyphs for a panel on another icon font, `titleColor` and `detailColor` the text, and `uppercase` the older look in capitals.

```qml
SectionHeading {
  title: "Mises à jour"
  detail: "3"
  refreshable: true
  refreshLabel: "Actualiser les mises à jour"
  refreshingLabel: "Actualisation…"
  onRefreshRequested: root.refresh()
}
```

## PanelRow

A row in a list: an `icon` (or an `iconSource` image), `primaryText`, a muted `secondaryText` and a `trailingControl` at the end, such as a `PanelButton` or a `PanelChip`. Give it the `controller` (the `FilterablePanel`) and its `entryKey`, and it follows the cursor, takes the cursor when the pointer moves over it and reports a click as `activated`. `showDivider: false` leaves the line off the first row in a card, and `pending` pulses it while what it started runs.

```qml
PanelRow {
  controller: filterController
  entryKey: modelData.key
  showDivider: index > 0
  primaryText: modelData.name
  secondaryText: modelData.version
  look: root.look
  onActivated: root.apply(modelData)
  trailingControl: Component {
    PanelButton { text: "Apply"; look: root.look }
  }
}
```

## SettingRow

A setting's `label`, with a muted `description` under it, beside its control at the end: a `Stepper`, a `PanelSegmented`, a `ToggleSwitch` or the panel's own, given as its child. It follows the cursor like a `PanelRow`; flag its entry `adjustable: true` so Left and Right change the control through `adjustRequested`.

## PanelButton

A pill-shaped button with a glyph (`icon`), `text` or both, `outlined` by default or `plain` with no border until it's under the pointer or cursor. `tooltipText` names it on hover, `hasCursor` puts the keyboard cursor on it, and `pending` pulses it while what it started runs, or dims it under reduced motion, still taking presses.

## PanelChip

A short status or count in a pill, such as "Up to date" or "3 to apply", with an optional glyph. `tone` colors its text, such as with a `StatusColors` color, and `tinted` colors its border too, for a state that needs noticing.

## PanelSegmented

One of a few `options`, strings or `{ value, label, tooltip }`, side by side in a pill with the chosen `value` filled. It sends `picked(value)`, and `next(direction)` gives the option one along for a panel's Left and Right.

When each option runs something, such as a blind position or a temperature preset, stepping through them shouldn't run each one. The panel then keeps its own cursor over the options instead: it sets `cursorValue` to the option it's on, moves it with Left and Right, follows `optionHovered(value)`, and picks the option on Enter. `fillWidth: true` shares the width evenly between the options, so a long set fits a row.

## Stepper

A value a step lower or higher at a time, as `−  30%  +`. The panel owns the value and its steps, which needn't be even: it shows `valueText`, answers `decreaseRequested` and `increaseRequested`, and sets `canDecrease` and `canIncrease` at the ends. `decreaseLabel` and `increaseLabel` name the buttons, `valueWidth` keeps them still as the value changes, and `pending` dims the value until a step lands.

## PlacePicker

Where on the screen something sits, from the eight places on a 3 by 3 grid with the middle left out. It shows the `current` place filled, sends `picked(place)`, and `next(direction)` steps through the places for a panel's Left and Right. `places` sets each cell's value, arrow and name, for a panel in another language.

## KeyList

The keys a panel or what it controls answers to, in `groups` of `{ title, rows }`, each row a `{ label, keys }`. Keep it under a heading that folds, so it's there when wanted and out of the way otherwise.

## EmptyState

What a list or card shows when there's nothing in it, or a short note on how to fill it: muted `text`, with an optional `icon`.

## PanelFlickable

A panel's scrolling body, smooth on the wheel and touchpad. `wheelStep` is the pixels one wheel notch moves (`92`), `wheelDuration` how long it takes in milliseconds (`200`, or none with animations off) and `touchpadMultiplier` how far a touchpad moves it (`6`).

## OutputView

Read-only monospace output, such as a log or a command's result, that scrolls once it passes `maxHeight` and keeps its text selectable. `followTail` keeps the newest output in view while a command runs, and `fillAlpha` and `borderAlpha` set the fill and border over `foreground`.

## Colors and fonts

Every component takes `foreground` and `fontFamily`, defaulting to the Omarchy theme's, so a panel passes the bar's once and each piece follows. `Themes.qml` from the [tokens](/targets) has every Groundwork theme's colors for a panel that offers them.

## StatusColors

The colors a bar widget or panel shows a state in, so each one doesn't pick its own:

| Property | Omarchy theme | Groundwork theme role |
| --- | --- | --- |
| `ok` | `green` | `success` |
| `running` | `blue` | `info` |
| `warning` | `yellow` | `warning` |
| `failed` | `urgent`, its `red` | `danger` |
| `muted` | `muted` | `text-secondary` |

By default they follow the Omarchy theme, read from its `colors.toml` (`color2`, `color4` and `color3` where it has no names) and read again when the theme changes. Set `roles` to a Groundwork theme's mode from `Themes.qml` to use its colors instead. Any one can be set on its own, such as `running` to `warning` for CI that shows in-progress runs in yellow:

```qml
readonly property StatusColors status: StatusColors {
  roles: root.groundworkTheme ? Themes.themes[root.groundworkTheme].dark : ({})
}

Text {
  text: "󰄬"
  color: root.status.ok
}
```

## Checking a panel

Keep what a panel shows in a file of its own, apart from the bar button and popup, as the template's `PanelContent.qml` is. Then draw it offscreen, in the current Omarchy theme, without opening anything on screen:

```sh
mise run look:panel -- templates/omarchy-panel/PanelContent.qml
mise run look:panel -- path/to/PanelContent.qml --keys "Down Down Right" --set keysExpanded=true --out look.png
```

It copies the file's folder and Groundwork's `qml/` in beside it, reports the QML errors it finds, and saves a picture at twice the size. `--keys` moves the content's `filterController` cursor first (Up, Down, Left, Right and Return), and `--set` gives it a property.

## Several plugins in one repository

A plugin loads from its own folder, so each takes its copies beside it. A repository that holds several plugins can sync the components into one shared folder instead and import it from each (`import "../../components"`), as long as it deploys that folder beside the plugins.
