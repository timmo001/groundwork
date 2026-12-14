---
title: Content and view state
description: How a view is kept as it was left, how unsaved changes, folds and long content behave, and how text renders.
---

## View state

How someone has set a view up to read it: the sort, the search, folded sections, filters and the chosen tab. It isn't data, which comes from the server, and it isn't a setting, which is an app-wide preference.

- The page sets how a view starts. The browser keeps only what someone changes, so a new default still reaches anyone who never touched it.
- It comes back as it was left, in that browser, under a `storage-key`. Keys read `app:view:part`, such as `upkeep:jobs:table`.
- A component with a `storage-key` keeps its own view state, so the page never has to. Code that keeps something of its own reads and writes through the same `getStorage()`.
- It goes in the URL only when a link should carry it, such as a search someone would share.

## Unsaved changes

A form that saves with a button, such as a settings page, holds edits until it's saved.

- Save is disabled until something changes, and again once it's saved.
- Leaving with unsaved changes asks first: a link to another page, back or forward, and closing or reloading the tab. Leaving puts the form back as it was saved.
- `DirtyState` and `confirmLeave` in groundwork-ui do both, and the router's `beforeLeave` holds the page while it asks. A dialog or popover that holds edits asks in place instead, through its own `dirty`.

## Folds

Expansion panels, and the groups in a table or list.

- Each starts as the page chooses: folded for long or reference content, open for what needs you.
- What's in a fold is drawn the first time it opens, never with the page, and stays drawn after that. With `gw-expansion`, that's its `draw`.
- Group headings sit on the page's own surface, the bottom layer, and the rows or cards in them sit raised on top.

## Long content

Anything that can grow past a screen, such as a table, a list, a feed or a diff, draws only the part in view. Inside a fold or a panel, it scrolls in its own frame up to a maximum height (`contained`), rather than stretching the page. Scrolling past either end of the frame scrolls the page, and so does scrolling over a frame with nothing more to show.

## Refreshing

Polling and live changes redraw only what changed, keyed by each item's id. They never reset view state, the scroll position or open folds.

## Text

Written text from people or agents, such as a description, a reason or a summary, renders as markdown, sanitized. Short plain values, such as a name or a version, stay plain text.
