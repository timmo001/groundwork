---
title: Content and view state
description: Remember a view between visits, protect unsaved edits and refresh long lists without losing the reader's place.
search:
  keywords:
    - storage-key
    - getStorage
    - localStorage
    - DirtyState
    - confirmLeave
    - beforeLeave
    - lazy rendering
    - virtual scrolling
    - contained
    - Markdown
    - meta-fluff
    - helper text
---

Keep the user's place when data changes. Remember how they arranged the view in this browser, and ask before discarding edits.

## View state

View state describes how someone reads a page: the sort order, search, folded sections, filters and selected tab. Keep it separate from server data and app-wide preferences.

| What to keep | Where |
| --- | --- |
| Starting values | Set defaults on the page. Save only changes so new defaults reach anyone who hasn't customized the view. |
| A component's state | Give the component a `storage-key` in the form `app:view:part`, such as `upkeep:jobs:table`. It saves and restores its own state. |
| The page's own state | Read and write through the same `getStorage()` helper. |
| State a link should carry | Put it in the URL, for example to share a search. |

## Unsaved changes

On a form with a Save button, such as a settings page, hold edits until the user saves. Enable Save only while values differ from the last save.

| Leaving by | How to ask first |
| --- | --- |
| Link, Back or Forward to another page | Call [`confirmLeave`](/components/helpers#forms) from the [router's `beforeLeave`](/systems/effect/lit#router). Hold the page until the user decides. |
| Closing or reloading the tab | Track changes with `DirtyState` from `@timmo001/groundwork-ui` so the browser can prompt. |
| Closing a [dialog](/components/dialog) or [popover](/components/popover) | Set its `dirty` property to ask in place. |

If the user leaves without saving, restore the last saved values.

## Folds

Start [expansion panels](/components/expansion-panel) and groups in a [table](/components/table) or [list](/components/list) closed for long or reference content. Open the ones that need attention. Put group headings on the page [surface](/design/foundations/color#surface-layers) and raise the rows or cards above them.

Wait until a fold first opens to draw its contents, then keep them. For `gw-expansion`, supply `draw` instead of building the content with the page.

## Long content

Render only a window of items around the visible part of a long table, list, feed or diff. Inside a fold or panel, use `contained` on a table or list to cap its height and scroll within its frame. Let the page scroll when the frame reaches either end or has nothing to scroll.

## Refreshing

Key each item by ID. On a poll or live update, redraw only what changed. Keep the current view state, scroll position and open folds.

## Text

Render descriptions, reasons and summaries from people or agents as [sanitized Markdown](/components/text-keys-and-codes#markdown). Keep short values such as names and versions in plain text.

### No meta-fluff

Don't write interface text that describes the interface. Let labels, controls, content and state speak for themselves, and leave out:

- Subtitles and captions that repeat or explain a clear label, such as "Opens your settings" under **Settings**.
- Counts, caveats and status narration, such as "Showing all 4 items" or "5 of the 6 featured, one at a time. 5 have music, off until you turn it on."
- Notes on what isn't there, such as "No music for this one".
- Instructions for ordinary controls, such as "Click to expand".

Add helper text only when something isn't obvious or could surprise someone, such as an action that can't be undone, a hidden shortcut or a disclosure people are owed.
