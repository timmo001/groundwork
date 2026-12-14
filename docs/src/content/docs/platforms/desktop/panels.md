---
title: Omarchy panels
description: Build and check a Quickshell panel with shared QML controls, keyboard navigation and the bar's theme.
search:
  keywords:
    - PanelLook
    - FilterablePanel
    - PanelCard
    - SectionHeading
    - PanelRow
    - PanelButton
    - PanelSegmented
    - StatusColors
    - mise run demo:panel
    - mise run look:panel
---

Run `mise run demo:panel` to try `templates/omarchy-panel`. Its QML components build on Quickshell and the Omarchy shell's `qs.Commons` and `qs.Ui`, so the panel matches the bar it opens from.

[Sync](/workflow/sync) the components from `qml/` into your app. Change their properties to adjust the defaults or wrap them to add behavior. Leave the synced copies intact.

| To build | Use |
| --- | --- |
| A shared look and status colors | [PanelLook](#panellook), [StatusColors](#statuscolors) |
| A scrollable panel with keyboard navigation | [PanelFlickable](#panelflickable), [FilterablePanel](#filterablepanel) |
| A header and groups of rows | [PanelHeader](#panelheader), [PanelCard](#panelcard), [SectionHeading](#sectionheading), [PanelRow](#panelrow) |
| An action or status | [PanelButton](#panelbutton), [PanelChip](#panelchip) |
| A setting | [SettingRow](#settingrow), [PanelSegmented](#panelsegmented), [Stepper](#stepper), [PlacePicker](#placepicker) |
| Help, a note or a log | [KeyList](#keylist), [EmptyState](#emptystate), [OutputView](#outputview) |

## PanelLook

Create one `PanelLook` and pass it as `look` to share colors and shapes across the panel:

```qml
readonly property PanelLook look: PanelLook {
  foreground: root.contentForeground
  cardRadius: Style.space(8)
}

PanelCard {
  look: root.look
}
```

Without a shared `look`, each component that takes one creates its own using its `foreground`. `PanelLook` derives colors from the theme's `foreground`, `background` and `accent`.

| Properties | What they control |
| --- | --- |
| `muted`, `mutedBlend` | Secondary text. Blend the foreground toward the background by `0.38` by default. Many themes' own muted color is too dim for text. |
| `raised`, `line`, `hover` | Raised card surface, thin row dividers and hover fill |
| `cursorBorder`, `controlBorder`, `selectedFill` | Keyboard cursor outline, outlined button border and selected option fill |
| `cardRadius`, `rowRadius`, `tileRadius` | Corners on cards, rows and icon tiles |
| `controlHeight`, `controlRadius` | Minimum control height and corner radius. Buttons, chips and choices are pills unless you set `controlRadius` to zero or more. |

## Interface rules in a panel

The [interface rules](/design/interfaces) hold in a panel too. In QML:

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

Use the shell's own controls where they fit. They follow the Omarchy theme's corners, which can be square. Set the radii below to match the rest of the panel.

| Need | Omarchy control |
| --- | --- |
| On or off | `ToggleSwitch` with `rounded: true` |
| A value in a range | `PanelSlider` |
| Confirmation before an irreversible action | `ConfirmDialog` |
| A name on hover | `PanelToolTip` |
| A popup and its bar button | `KeyboardPanel`, `Panel` and `BarIconButton` |
| A row or field | `CursorSurface` or a field with `radius: look.rowRadius` |
| A button or chip | `PanelActionButton` or a chip with `radius: height / 2` |

## FilterablePanel

Give `FilterablePanel` a `model` of entries with `key`, `primaryText`, `secondaryText`, `tertiaryText` and `section`. It filters rows and moves the keyboard cursor. The panel handles its signals.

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

Mark back buttons, heading buttons and settings `navigation: true`. They stay reachable under any filter. Resetting or changing the filter starts the cursor on the first non-navigation row.

| To change | Set or call |
| --- | --- |
| Cursor order | `navigationModel` in place of the filtered rows |
| Filtering | `bypassFilter: true` to filter in the panel, or `filterEnabled: false` to turn off typing |
| Key handling | `keyboardEnabled: false` while another control has the keys |
| Pointer tracking | `pointerMovedTo(globalPoint)` checks for movement. `hoverKey(key, globalPoint)` moves the cursor to the key only if the pointer moved. |

## PanelHeader

Set `iconComponent` for the icon tile, `title` for the panel name and `meta` for a short description below it. `detail` adds a status chip at the end. Set its color with `detailTone`, tint it with `detailTinted` and add your own `trailingControl` after it.

Set `backText` to put a back button first. Its tooltip names the button for both pointer and keyboard users. `backIcon` sets the glyph.

## PanelCard

Start with a `SectionHeading`, then stack rows, settings or other content close together with `spacing`. The rows draw their own dividers.

- **Flat (default):** the heading spans the full width. The card passes `rowIndent` to the `indent` property of `PanelRow`, `SettingRow`, `EmptyState`, `KeyList` and any custom row that exposes it.
- **`raised: true`:** the group sits on a raised, rounded card with no indent by default.

## SectionHeading

Write the group's `title` in sentence case. It appears in bold inside a rounded outline with a faint fill. For a plain title, set `outlined: false`.

| Feature | Properties |
| --- | --- |
| Content | Add an `icon`, a `detail` such as the count or selected value, and a `trailingControl`. |
| Refresh | `refreshable` adds a button that pulses while `refreshing`. Set `hasCursor` to put the keyboard cursor on it. |
| Tooltip | `refreshLabel` and `refreshingLabel` default to “Refresh” and “Refreshing” followed by the lowercase title. |
| Collapse | `collapsible` adds a chevron. `expanded` sets its direction and `toggleHasCursor` puts the cursor on the heading. |
| Icon font | Set `refreshIcon`, `expandedIcon` and `collapsedIcon` to your font's glyphs. |
| Colors and case | Set `fill`, `outline`, `titleColor` and `detailColor`. Use `uppercase` for the older all-caps style. |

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

Give each row an `icon` or `iconSource` image, `primaryText`, muted `secondaryText` and a `trailingControl` such as a `PanelButton` or `PanelChip`.

Pass the `FilterablePanel` as `controller` and the row's `entryKey` to track the cursor as the pointer moves. Handle row clicks with `onActivated`. A trailing button handles its own clicks. Hide the first divider with `showDivider: false` and set `pending` to pulse the row while its action runs.

```qml
PanelRow {
  id: row
  controller: filterController
  entryKey: modelData.key
  showDivider: index > 0
  primaryText: modelData.name
  secondaryText: modelData.version
  look: root.look
  onActivated: root.apply(modelData)
  trailingControl: Component {
    PanelButton { text: "Apply"; look: root.look; onClicked: row.activated() }
  }
}
```

## SettingRow

Set `label` and a muted `description` below it. Add a `Stepper`, `PanelSegmented`, `ToggleSwitch` or custom control as a child to place it at the end. The row tracks the cursor like `PanelRow`. Mark the entry `adjustable: true` to handle Left and Right with `adjustRequested`.

## PanelButton

Use `icon`, `text` or both. The default `variant` is `outlined`. With `plain`, the border appears only under the pointer or keyboard cursor. Set `tooltipText` for the hover label and `hasCursor` for the keyboard cursor.

While `pending`, the button still accepts presses. It pulses, or dims with reduced motion.

## PanelChip

Show a short status or count in a pill, such as “Up to date” or “3 to apply”, with an optional glyph. Set `tone` to a [status color](#statuscolors) for the text. Set `tinted` to color the border too.

## PanelSegmented

Pass `options` as strings or `{ value, label, tooltip }` objects. The pill shows the options side by side and fills the selected `value`. Listen for `picked(value)` and use `next(direction)` to step left or right.

For actions like moving a blind or setting a temperature, avoid applying every option as the cursor passes. Track `cursorValue` separately, move it with Left and Right or `optionHovered(value)`, then apply the choice on Enter. Set `fillWidth: true` to divide the row evenly among many options.

## Stepper

Show `valueText` between two buttons, as in `−  30%  +`. Handle `decreaseRequested` and `increaseRequested` in the panel so steps can be uneven. Set `canDecrease` and `canIncrease` at the limits.

Name the buttons with `decreaseLabel` and `increaseLabel`. `valueWidth` keeps them still as the value changes. Set `pending` to dim the value until the change takes effect.

## PlacePicker

Choose one of eight screen positions on a 3 by 3 grid with the center left empty. The `current` cell is filled. Handle `picked(place)` and use `next(direction)` for Left and Right. To translate the picker, set each cell's value, arrow and name in `places`.

## KeyList

List the panel's shortcuts or those of the app it controls under a collapsible heading. Pass `groups` of `{ title, rows }`, with `{ label, keys }` for each row.

## EmptyState

Use muted `text` and an optional `icon` to explain why a list or card is empty or how to fill it.

## PanelFlickable

Wrap the panel body for smooth wheel and touchpad scrolling. Each wheel notch moves `wheelStep` pixels (92) over `wheelDuration` milliseconds (200, or no animation with motion off). `touchpadMultiplier` scales touchpad movement and defaults to 6.

## OutputView

Show a log or command result as selectable, read-only monospace text. It scrolls past `maxHeight`. Set `followTail` to keep the latest output visible and adjust `fillAlpha` and `borderAlpha` for the fill and border over `foreground`.

## Colors and fonts

Text controls default to the Omarchy theme's `foreground` and `fontFamily`, except `OutputView`, which defaults to monospace. Pass the bar's values to match it. To offer Groundwork themes, use the colors in the generated [`Themes.qml`](/platforms#generated-outputs).

## StatusColors

Use the same state colors in a panel and its bar widget:

| Property | Omarchy theme | Groundwork theme role |
| --- | --- | --- |
| `ok` | `green` | `success` |
| `running` | `blue` | `info` |
| `warning` | `yellow` | `warning` |
| `failed` | `urgent`, its `red` | `danger` |
| `muted` | `muted` | `text-secondary` |

`StatusColors` reads the Omarchy theme's `colors.toml` on load and when the foreground or accent changes. If green, blue and yellow have no names, it reads `color2`, `color4` and `color3` respectively.

Override a single property, such as setting `running` to `warning` to show CI runs in yellow. To use all the colors from one Groundwork theme mode, set `roles`:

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

Keep the content separate from the bar button and popup, as in the template's `PanelContent.qml`. Draw it offscreen in the current Omarchy theme:

```sh
mise run look:panel -- templates/omarchy-panel/PanelContent.qml
mise run look:panel -- path/to/PanelContent.qml --keys "Down Down Right" --set keysExpanded=true --out look.png
```

`look:panel` copies the content's folder and Groundwork's `qml/` beside it, reports QML errors and saves a picture at twice the size. Before capture, `--keys` sends Up, Down, Left, Right or Return to the content's `filterController` and `--set` sets a property.

## Several plugins in one repository

A plugin loads from its own folder, so keep its copies there. For several plugins in one repository, you can [sync](/workflow/sync) to a shared folder and use `import "../../components"` in each plugin. Deploy that folder alongside the plugins.
