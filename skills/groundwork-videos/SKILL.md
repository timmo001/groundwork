---
name: groundwork-videos
description: Decide whether a video beats a picture, and make a Groundwork MP4 with groundwork-pages demo, from a web page, a terminal or a recorded desktop. Use when showing motion, an interaction, a layout that shifts while loading or a new interface in a pull request, Plannotator Inbox thread, report or release update, or when offering a video in a closing question.
---

# Groundwork videos

Make short, readable videos of the real thing with `@timmo001/groundwork-pages`. Treat what's here as defaults and adjust when the subject calls for it. The full standard is the [Videos](https://groundwork.timmo.dev/workflow/presenting/videos) page, and the command is [Demo videos](https://groundwork.timmo.dev/workflow/demo-videos); read them through the `docs-groundwork` MCP server (`get_page`) before making one.

## 1. Decide whether a video beats a picture

**If a picture would show the same thing, send the picture.** A video has to show what a still cannot: a change over time, an interaction, a position that moves. A timing chart on its own counts as a picture, unless the race itself is the point.

Prefer a video for motion (a layout shifting while a page loads, a drag), an interaction that behaves differently (a double click, a shortcut, an event firing twice), a sequence of states, a stack of related changes or variants, or an interface the reader can't picture yet. Stay with screenshots, a table or a `gw-compare` page (`groundwork-pages`) for numbers, a single wording or layout check, pixel-level checks, text to read closely and static states, and plain text for internal, config or API changes.

Make one video per change, with the whole comparison in it. When offering a video unprompted, put it in the closing question and make it only if the reader asks.

## 2. Make it

Write `docs/demos/<slug>.demo.yml` in the project's Git repository (`groundwork-pages demo new <slug>` starts a web one, `demo new <slug> terminal` a terminal one, `demo new <slug> recording` one from footage), then:

```sh
bunx @timmo001/groundwork-pages demo docs/demos/<slug>.demo.yml --base <address>
```

It records, renders, checks and writes the manifest. A terminal demo also needs termctrl. Commit the manifest only after the files are uploaded.

Pick `source` by what has to be on screen. `web` and `terminal` are recorded by Groundwork and remade by one command. `recording` is only for what neither can film: several windows, a desktop notification or panel, a live server or hardware. There the project's own script (`recording: make`) or a take made already (`recording: take`) hands over the clip and when each step happened. Record large, check in the script that each step had its effect, and look at every frame for names.

For a walkthrough a person should drive on Linux/Hyprland, write a 3 to 5 step shot list (`steps: [{ prompt, caption }]`) and have them run:

```sh
bunx @timmo001/groundwork-pages video perform ./shots.yaml -o ./take --region 1280x720+80+60
```

It writes a take and prints how to make a demo of it. A take isn't cut. Plain typing and password fields are never logged.

## 3. Check before sending

- Look at the contact sheet, then the clip. Every time.
- Size: 1920x1080. Text drawn for the video at least 18px, text in the footage at least 12px.
- The app's own Groundwork theme, dark unless light fits the subject.
- Silent, unless it's a launch or announcement. Pull requests always silent.
- At most one highlight, for 1 to 2 s, on what proves the result, never on a change that's already plain to see.
- Numbers and events read from the capture, never estimated.
- No title or end matter the viewer doesn't need, no fake window buttons, no zoom over real UI, no page controls or browser chrome.
- H.264 MP4 under 10 MB, and no longer than it needs.

## What `demo` can't do yet

A closed loop (silent, no title or end card, under 5 MB), a portrait (1080x1350) or vertical (1080x1920) clip, and before and after side by side. Use the pinned last version with the old renderer, `bunx @timmo001/groundwork-pages@0.133.0 video new|check|render`; Remotion; or, for letters that move one by one, a Bloodshot project of your own with static font files. The Videos page's Alternatives section has the detail.
