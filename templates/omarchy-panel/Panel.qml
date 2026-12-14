// The Groundwork demo app as an Omarchy panel: a bar button with the pending
// count, opening a keyboard panel with PanelContent.qml in it. It uses the
// shared panel components from groundwork's qml/, which the dev script copies
// in beside it. Docs: https://groundwork.timmo.dev/platforms/desktop/panels
import QtQuick
import Quickshell
import qs.Commons
import qs.Commons as Commons
import qs.Ui

Panel {
  id: root
  moduleName: "timmo.groundwork-demo"
  ipcTarget: "timmo.groundwork-demo"

  readonly property color contentForeground: bar ? bar.foreground : Commons.Color.foreground
  readonly property string contentFontFamily: bar ? bar.fontFamily : Style.font.family

  onOpenedChanged: if (opened) {
    content.reset()
    Qt.callLater(function() { content.filterController.forceActiveFocus() })
  }

  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  BarIconButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    text: "󰏗"
    labelText: content.pendingCount > 0 ? String(content.pendingCount) : ""
    fixedWidth: vertical || labelText === "" ? (vertical ? -1 : slotSize) : -1
    tooltipText: content.pendingCount > 0 ? content.pendingCount + " to apply" : "Everything is up to date"
    onPressed: function(buttonCode) { root.toggle() }
  }

  KeyboardPanel {
    id: panel
    anchorItem: button
    owner: root
    bar: root.bar
    open: root.opened
    focusTarget: content.filterController
    contentWidth: panel.fittedContentWidth(Style.space(440))
    contentHeight: panel.fittedContentHeight(content.implicitHeight, panel.screenH * 0.8)

    PanelContent {
      id: content
      anchors.fill: parent
      foreground: root.contentForeground
      fontFamily: root.contentFontFamily
      onCloseRequested: root.close()
      onTabRequested: function(direction) { root.switchPanel(direction) }
    }
  }
}
