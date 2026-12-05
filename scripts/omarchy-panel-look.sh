#!/usr/bin/env bash
# Draws an Omarchy panel's content offscreen, in the current Omarchy theme, and
# saves it as a picture, so a panel can be looked at without opening it on
# anyone's screen. Run through `mise run look:panel -- <content.qml>`.
#
# The content is an Item that fills the panel, such as the template's
# PanelContent.qml. Its folder's QML files and groundwork's qml/ are copied in
# beside it, so the shared components it uses resolve as they do in a plugin.
#
#   --set property=value  give the content a property first (a number, true or
#                         false, or else a string), such as keysExpanded=true
#   --keys "Down Right"   move a FilterablePanel's cursor first, through the
#                         content's `filterController`: Up, Down, Left, Right
#                         and Return
#   --width 440           the panel's width in pixels
#   --out file.png        where to save it

set -euo pipefail

usage="Usage: omarchy-panel-look.sh <content.qml> [--set property=value]... [--keys \"Down Right\"] [--width px] [--out file.png]"
repo_dir="$(realpath "$(dirname "${BASH_SOURCE[0]}")/..")"

if [[ -z ${1:-} || $1 == -* ]]; then
  echo "$usage" >&2
  exit 2
fi
content=$(realpath "$1")
shift
out=""
width=440
keys=""
sets="{}"
while (( $# )); do
  case $1 in
    --out) out=${2:?--out needs a file}; shift 2 ;;
    --width) width=${2:?--width needs a number}; shift 2 ;;
    --keys) keys=${2:?--keys needs key names}; shift 2 ;;
    --set)
      if [[ ${2:-} != [A-Za-z_]*=* ]]; then
        echo "--set takes property=value, like --set keysExpanded=true" >&2
        exit 2
      fi
      sets=$(jq -c --arg key "${2%%=*}" --arg value "${2#*=}" '. + {($key): ($value | try fromjson catch $value)}' <<<"$sets")
      shift 2 ;;
    *) echo "$usage" >&2; exit 2 ;;
  esac
done
[[ -n $out ]] || out=$(mktemp --suffix=.png -p "${TMPDIR:-/tmp}" panel-look-XXXXXX)
: "${OMARCHY_PATH:=/usr/share/omarchy}"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/config" "$work/panel"
for item in "$OMARCHY_PATH"/shell/*; do
  [[ $(basename "$item") == "shell.qml" ]] || ln -s "$item" "$work/config/$(basename "$item")"
done
# Groundwork's components first, so the panel's own copies win where both exist
cp "$repo_dir"/qml/*.qml "$work/panel/"
cp "$(dirname "$content")"/*.qml "$work/panel/"

component_url=$(jq -Rn --arg path "$work/panel/$(basename "$content")" '"file://" + ($path | split("/") | map(@uri) | join("/"))')
shot_path=$(jq -Rn --arg path "$work/shot.png" '$path')
key_list=$(jq -Rn --arg keys "$keys" '$keys | split(" ") | map(select(length > 0))')

cat > "$work/config/shell.qml" <<EOF
import QtQuick
import Quickshell
import qs.Commons as Commons

ShellRoot {
  id: root
  property var content
  property int step: 0
  property var keys: $key_list

  FloatingWindow {
    id: win
    implicitWidth: $width + 40
    implicitHeight: 1600
    color: Commons.Color.background

    Rectangle {
      id: frame
      width: $width + 40
      height: (root.content ? root.content.implicitHeight : 0) + 40
      color: Commons.Color.background
      Item { id: host; x: 20; y: 20; width: $width; height: root.content ? root.content.implicitHeight : 0 }
    }
  }

  function press(key) {
    var panel = root.content.filterController
    if (!panel) {
      console.log("LOOK_ERROR --keys needs a filterController property on the content")
      Qt.quit()
      return
    }
    var entry = panel.selectedEntry()
    if (key === "Down") panel.moveCursor(1)
    else if (key === "Up") panel.moveCursor(-1)
    else if ((key === "Left" || key === "Right") && entry && entry.adjustable === true)
      panel.adjustRequested(entry, key === "Left" ? -1 : 1)
    else if (key === "Return" && entry) panel.activateRequested(entry, 0)
  }

  Timer {
    interval: 400
    repeat: true
    running: true
    onTriggered: {
      if (root.step === 0) {
        var component = Qt.createComponent($component_url)
        if (component.status !== Component.Ready) {
          console.log("LOOK_ERROR " + component.errorString())
          Qt.quit()
          return
        }
        root.content = component.createObject(host, { width: $width })
        if (!root.content) {
          console.log("LOOK_ERROR could not create the content: " + component.errorString())
          Qt.quit()
          return
        }
        var sets = $sets
        for (var key in sets) {
          if (!(key in root.content)) {
            console.log("LOOK_ERROR --set " + key + ": the content has no property " + key)
            Qt.quit()
            return
          }
          root.content[key] = sets[key]
        }
        // As the panel does when it opens
        if (typeof root.content.reset === "function") root.content.reset()
        for (var i = 0; i < root.keys.length; i++) root.press(root.keys[i])
      } else if (root.step === 2) {
        frame.grabToImage(function(result) {
          result.saveToFile($shot_path)
          console.log("LOOK_SAVED " + Math.round(frame.width) + "x" + Math.round(frame.height))
          Qt.quit()
        })
      }
      root.step++
    }
  }
}
EOF

# Always offscreen: nothing opens on the screen
QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software QT_QPA_PLATFORMTHEME='' QT_STYLE_OVERRIDE='' \
  timeout 30 quickshell -p "$work/config" --no-color >"$work/log" 2>&1 </dev/null || true

problems=$( { grep -E "WARN|ERROR" "$work/log" | grep -F "$work/panel" | sed "s#file://$work/panel/##; s#$work/panel/##" || true
  grep "LOOK_ERROR" "$work/log" | sed 's/^.*LOOK_ERROR //' || true; } \
  | sed -E 's/^ *(WARN|ERROR)[^:]*: //' | sort -u | head -30)
if [[ ! -s $work/shot.png ]]; then
  echo "The panel didn't render." >&2
  [[ -n $problems ]] && echo "$problems" >&2
  exit 1
fi
magick "$work/shot.png" -resize '200%' "$out"
echo "screenshot: $out"
echo "size: $(grep -oE 'LOOK_SAVED [0-9]+x[0-9]+' "$work/log" | cut -d' ' -f2), shown at 2x"
if [[ -n $problems ]]; then
  echo "problems:"
  echo "$problems"
  exit 1
fi
