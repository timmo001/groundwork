// What the Groundwork demo panel shows: the fixture items to apply, a restart,
// a couple of settings and the keys. Kept apart from Panel.qml's bar button
// and popup, so `mise run look:panel` can draw it offscreen.
// Docs: https://groundwork.timmo.dev/platforms/desktop/panels
import QtQuick
import QtQuick.Controls
import qs.Commons
import qs.Commons as Commons
import qs.Ui

Item {
  id: root

  property color foreground: Commons.Color.foreground
  property string fontFamily: Style.font.family

  // The same fixture items as @timmo001/groundwork-demo's fixtureItems.
  readonly property var fixtureItems: [
    { id: "tools", name: "mise tools", description: "Bun, Node and the linters the checks run", current: "2026.10.4", available: "2026.11.0", pending: true },
    { id: "skills", name: "Shared skills", description: "Agent skills synced from the skills repository", current: "a1c09e2", available: "f42b7d0", pending: true },
    { id: "themes", name: "Themes", description: "Groundwork's tokens and theme CSS", current: "0.3.1", available: "0.3.1", pending: false },
    { id: "firmware", name: "Firmware", description: "The machine's BIOS and device firmware", current: "1.19", available: "1.21", pending: true }
  ]
  property var items: fixtureItems
  property string lastAction: ""
  // How often to check for updates, in hours, stepped through uneven levels.
  readonly property var checkLevels: [1, 2, 4, 8, 12, 24]
  property int checkLevel: 3
  property bool notify: true
  property bool keysExpanded: false

  readonly property int pendingCount: items.filter(function(item) { return item.pending }).length
  readonly property alias filterController: filterController

  signal closeRequested()
  signal tabRequested(int direction)

  // Groundwork's look in the Omarchy theme's colors, shared by every piece
  readonly property PanelLook look: PanelLook { foreground: root.foreground }
  // The Omarchy theme's status colors, or a Groundwork theme's with
  // `roles: Themes.themes.base.dark`
  readonly property StatusColors status: StatusColors {}

  // The cursor's path: the header's and the card's buttons, then the items,
  // then the settings and the keys, which show only with no filter
  readonly property var rows: {
    var result = [
      { key: "action:restart", kind: "action", action: "restart", navigation: true },
      { key: "action:apply", kind: "action", action: "apply", navigation: true }
    ]
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      result.push({ key: "item:" + item.id, kind: "item", value: item, primaryText: item.name, secondaryText: item.description })
    }
    if (filterController.filterText === "") {
      result.push({ key: "setting:check", kind: "setting", navigation: true, adjustable: true })
      result.push({ key: "setting:notify", kind: "setting", navigation: true, adjustable: true })
      result.push({ key: "heading:keys", kind: "heading", navigation: true })
    }
    return result
  }
  readonly property var itemRows: filterController.filteredModel.filter(function(entry) { return entry.kind === "item" })

  readonly property var keyGroups: [
    { title: "List", rows: [
      { label: "Filter", keys: "Type" },
      { label: "Move", keys: "Up · Down" },
      { label: "Apply or run", keys: "Enter" },
      { label: "Change a setting", keys: "Left · Right" }
    ] },
    { title: "Panel", rows: [
      { label: "Clear the filter, then close", keys: "Esc" },
      { label: "Next panel", keys: "Tab" }
    ] }
  ]

  function reset() {
    filterController.reset()
  }

  function applyItem(id) {
    items = items.map(function(item) {
      return item.id === id || id === "" ? Object.assign({}, item, { current: item.available, pending: false }) : item
    })
  }

  function stepCheck(direction) {
    checkLevel = Math.max(0, Math.min(checkLevels.length - 1, checkLevel + direction))
  }

  function activateEntry(entry) {
    if (entry.kind === "item") {
      if (!entry.value.pending) return
      applyItem(entry.value.id)
      lastAction = "Applied " + entry.value.name
    } else if (entry.action === "apply") {
      const count = pendingCount
      applyItem("")
      lastAction = count > 0 ? "Applied " + count + (count === 1 ? " item" : " items") : "Nothing to apply"
    } else if (entry.action === "restart") {
      items = fixtureItems
      lastAction = "Restarted, back to the fixture items"
    } else if (entry.key === "setting:notify") {
      notify = !notify
    } else if (entry.kind === "heading") {
      keysExpanded = !keysExpanded
    }
  }

  function adjustEntry(entry, direction) {
    if (entry.key === "setting:check") stepCheck(direction)
    else if (entry.key === "setting:notify") notify = direction > 0
  }

  function hasCursor(key) {
    return filterController.cursorActive && filterController.cursorKey === key
  }

  implicitHeight: contentColumn.implicitHeight

  FilterablePanel {
    id: filterController
    anchors.fill: parent
    model: root.rows
    onActivateRequested: function(entry, modifiers) { root.activateEntry(entry) }
    onAdjustRequested: function(entry, direction) { root.adjustEntry(entry, direction) }
    onCloseRequested: root.closeRequested()
    onTabRequested: function(direction) { root.tabRequested(direction) }

    PanelFlickable {
      id: panelFlick
      anchors.fill: parent
      contentWidth: width
      contentHeight: contentColumn.implicitHeight
      clip: true
      boundsBehavior: Flickable.StopAtBounds
      flickableDirection: Flickable.VerticalFlick
      interactive: contentHeight > height
      ScrollBar.vertical: ScrollBar { policy: ScrollBar.AsNeeded }

      Column {
        id: contentColumn
        width: panelFlick.width
        spacing: Style.space(14)

        PanelHeader {
          title: filterController.filterText !== "" ? "“" + filterController.filterText + "”" : "Updates"
          meta: root.lastAction !== "" ? root.lastAction : "What this machine has waiting"
          detail: root.pendingCount > 0 ? root.pendingCount + " to apply" : "Up to date"
          detailTone: root.pendingCount > 0 ? root.status.warning : root.status.ok
          detailTinted: root.pendingCount > 0
          foreground: root.foreground
          fontFamily: root.fontFamily
          look: root.look
          iconComponent: Component {
            Text {
              text: "󰏗"
              color: root.foreground
              font.family: root.fontFamily
              font.pixelSize: Style.font.title
            }
          }
          trailingControl: Component {
            PanelButton {
              variant: "plain"
              icon: "󰜉"
              tooltipText: "Restart"
              hasCursor: root.hasCursor("action:restart")
              foreground: root.foreground
              fontFamily: root.fontFamily
              look: root.look
              onClicked: root.activateEntry({ action: "restart" })
            }
          }
        }

        PanelCard {
          look: root.look

          SectionHeading {
            title: "Items"
            foreground: root.foreground
            fontFamily: root.fontFamily
            look: root.look
            trailingControl: Component {
              PanelButton {
                variant: "plain"
                icon: "󰚰"
                text: "Apply all"
                enabled: root.pendingCount > 0
                hasCursor: root.hasCursor("action:apply")
                foreground: root.foreground
                fontFamily: root.fontFamily
                look: root.look
                onClicked: root.activateEntry({ action: "apply" })
              }
            }
          }

          Repeater {
            model: root.itemRows

            PanelRow {
              id: row
              required property var modelData
              required property int index
              readonly property bool pending: modelData.value.pending
              controller: filterController
              entryKey: modelData.key
              showDivider: index > 0
              foreground: root.foreground
              fontFamily: root.fontFamily
              look: root.look
              primaryText: modelData.primaryText
              secondaryText: row.pending
                ? modelData.value.current + " → " + modelData.value.available
                : modelData.value.current
              onActivated: root.activateEntry(modelData)
              trailingControl: row.pending ? applyButton : upToDate

              Component {
                id: applyButton
                PanelButton {
                  text: "Apply"
                  foreground: root.foreground
                  fontFamily: root.fontFamily
                  look: root.look
                  onClicked: root.activateEntry(row.modelData)
                }
              }

              Component {
                id: upToDate
                PanelChip {
                  icon: "󰄬"
                  text: "Up to date"
                  tone: root.status.ok
                  foreground: root.foreground
                  fontFamily: root.fontFamily
                  look: root.look
                }
              }
            }
          }

          EmptyState {
            visible: root.itemRows.length === 0
            text: "No matches for “" + filterController.filterText + "”"
            fontFamily: root.fontFamily
            look: root.look
          }
        }

        PanelCard {
          visible: filterController.filterText === ""
          look: root.look

          SectionHeading {
            title: "Settings"
            foreground: root.foreground
            fontFamily: root.fontFamily
            look: root.look
          }

          SettingRow {
            controller: filterController
            entryKey: "setting:check"
            showDivider: false
            label: "Check every"
            description: "Left and Right change it"
            foreground: root.foreground
            fontFamily: root.fontFamily
            look: root.look

            Stepper {
              valueText: root.checkLevels[root.checkLevel] + (root.checkLevels[root.checkLevel] === 1 ? " hour" : " hours")
              valueWidth: Style.space(72)
              canDecrease: root.checkLevel > 0
              canIncrease: root.checkLevel < root.checkLevels.length - 1
              decreaseLabel: "Check more often"
              increaseLabel: "Check less often"
              foreground: root.foreground
              fontFamily: root.fontFamily
              look: root.look
              onDecreaseRequested: root.stepCheck(-1)
              onIncreaseRequested: root.stepCheck(1)
            }
          }

          SettingRow {
            controller: filterController
            entryKey: "setting:notify"
            label: "Notify"
            foreground: root.foreground
            fontFamily: root.fontFamily
            look: root.look

            ToggleSwitch {
              checked: root.notify
              rounded: true
              foreground: root.foreground
              onToggled: root.notify = !root.notify
            }
          }
        }

        PanelCard {
          visible: filterController.filterText === ""
          look: root.look

          SectionHeading {
            title: "Keys"
            detail: root.keyGroups.reduce(function(count, group) { return count + group.rows.length }, 0)
            collapsible: true
            expanded: root.keysExpanded
            toggleHasCursor: root.hasCursor("heading:keys")
            foreground: root.foreground
            fontFamily: root.fontFamily
            look: root.look
            onToggleHovered: function(globalPoint) { filterController.hoverKey("heading:keys", globalPoint) }
            onToggleRequested: root.keysExpanded = !root.keysExpanded
          }

          KeyList {
            visible: root.keysExpanded
            topPadding: Style.space(4)
            bottomPadding: Style.space(8)
            groups: root.keyGroups
            foreground: root.foreground
            fontFamily: root.fontFamily
            look: root.look
          }
        }
      }
    }
  }
}
