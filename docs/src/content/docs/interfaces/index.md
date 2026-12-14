---
title: Interfaces
description: How an app's screens hold up as they grow, answer every press, and share keys, gestures and help.
---

How an app's pages hold up as they grow. Groundwork's components do most of this themselves, so a page gets it by using them: [tables](/components/table) and [expansion panels](/components/expansion-panel) keep their own view state and draw on open, and long lists are windowed.

Agents building, laying out or reviewing a page or app on Groundwork load the `groundwork-interfaces` skill, which checks these rules with the [foundations](/foundations) they rest on: [touch targets](/foundations/spacing#touch-targets), [layout](/foundations/layout) and [motion](/foundations/motion).

- [Content and view state](/interfaces/content): view state, unsaved changes, folds, long content, refreshing and text.
- [Responding](/interfaces/responding): answering a press at once, loading, one press doing one thing, and modes.
- [Keys](/interfaces/keys): a page's own shortcuts, and whose keys they never take.
- [Touch](/interfaces/touch): one set of gestures on a touch screen.
- [Help](/interfaces/help): the button and key that list a page's gestures and shortcuts.
- [Controls over a picture](/interfaces/controls-over-a-picture): player controls that hide, and text that stays clear of the picture.
- [Zooming a picture](/interfaces/zooming-a-picture): steps, pinch and drag.
- [Steering](/interfaces/steering): moving a camera by dragging its picture.
