---
name: groundwork-videos
description: Decide whether a video beats a picture, and scaffold, check and render a Groundwork MP4 with groundwork-pages video. Use when showing motion, an interaction, a layout that shifts while loading or a new interface in a pull request, Plannotator Inbox thread, report or release update, or when offering a video in a closing question.
---

# Groundwork videos

Make short, readable videos using real Groundwork tokens, themes and components, rendered frame by frame to H.264 MP4 with `@timmo001/groundwork-pages`. Everything here is guidance rather than a hard rule: treat these as defaults and adjust when the subject calls for it. The full standard is the [Videos](https://groundwork.timmo.dev/workflow/presenting/videos) page; read it through the `docs-groundwork` MCP server (`get_page`) when something here isn't enough.

## 1. Decide whether a video beats a picture

**If a picture would show the same thing, send the picture.** A video has to show what a still cannot: a change over time, an interaction, a position that moves. A timing chart on its own counts as a picture, unless the race itself is the point (serial work finishing step by step while parallel work finishes early).

Prefer a video when the change involves:

- **Motion or position**: a layout shifting while a page loads, a cursor moving, a drag.
- **An interaction that behaves differently**: a double click, a shortcut, an event firing twice, shown as A then B in one frame with the cursor, the keys and the events counted beside it.
- **A sequence of states**: several steps that would otherwise take a wall of screenshots.
- **A stack of related changes or a variant matrix**: one clip stepping through them, not separate clips or walls of images.
- **A new interface**: something the reader cannot picture from text alone.

Make one video per change, with the whole comparison in one frame: no second view repeating it and no separate video per side.

Stay with still screenshots, a table or a `gw-compare` page (`groundwork-pages`) for numbers, a single wording or layout check, pixel-level checks, text that must be read closely (logs, code, truncation) or static error and empty states, and plain text for internal, config or API changes. When offering a video unprompted at the end of a task, put it in the closing question alongside the other evidence and render it only if the reader asks for it.

## 2. Capture the real thing

For a tour of an app's web page or a terminal (a captioned video with a title card, for its docs or a release), don't capture by hand: write `docs/demos/<slug>.demo.yml` in the project's Git repository (`groundwork-pages demo new <slug>` starts a web one, `demo new <slug> terminal` a terminal one, `demo new <slug> recording` one from footage) and run `groundwork-pages demo <file> --base <address>`. It records, renders, checks and writes the manifest. A terminal demo also needs termctrl 1.2.1, and fetches Geist Mono itself. Follow [Demo videos](https://groundwork.timmo.dev/workflow/demo-videos), and commit the manifest only after the files are uploaded.

Pick `source` by what has to be on screen. `web` for one web page and `terminal` for a command-line tool, as Groundwork records those itself and they're remade by one command. `recording` only for what neither can film: several screens in one picture, a desktop notification or panel, a live server or hardware. There the project's own script (`recording: make`) or a take made already (`recording: take`, a `video perform` take included) hands over the clip and when each step happened. Record large, check in the script that each step had its effect, and look at every frame for names.

The rest of this skill is for clips that explain a change.

- Make it from a real case: the real page or element, captured the same way on both sides, with the numbers and events read from the capture (the 44 px a paragraph moved, the `dismiss` events a click fired), never estimated.
- Size or crop the app or page before recording (browser zoom or text size) and keep that scale fixed. Do not rely on animated zoom inside the video.
- Play the recording in a `gw-video-clip` seeked from `renderAt(t)`, inside an A/B. Draw the cursor, the keys, the highlight and the caption over it with the video elements, not into the recording. For terminal runs, record with `termctrl` and export without its branded footer, with `--font-family` set to an installed monospace font (otherwise the text can render blank).
- Pass data the capture produced (event times, measurements) with `--data <file.json>`; the page reads it as `window.videoData`. Set `window.videoReady` to a promise when the page loads anything asynchronously.

## 3. Scaffold, check and render

Work in a scratch folder, then:

```sh
bunx @timmo001/groundwork-pages video new <folder> [--kind release]
# edit <folder>/page.html (uses <gw-video-stage> and Groundwork video elements)
bunx @timmo001/groundwork-pages video check <folder>/page.html -o <folder>/check [--data data.json]
bunx @timmo001/groundwork-pages video render <folder>/page.html -o <folder>/out.mp4 --fps 60 [--data data.json]
```

- `video new` starts the technical template: an A/B of one interaction with a cursor, keys, one highlight on the status that proves the result and one caption. `--kind release` starts a 4:5 piece with a camera push on a framed real recording and a short end card. The commands run through Bun, and need Chromium and `ffmpeg`.
- `video perform` is for **human-performed walkthroughs** where the person's own pacing or native/multi-window flow matters (agent-made fixes, terminal runs and A/Bs stay agent-made with `browse`, `termctrl` and `video new`). Write a 3 to 5 step JSON or YAML shot list (`steps: [{ prompt, caption, label }]`), then run:

```sh
bunx @timmo001/groundwork-pages video perform ./shots.yaml -o ./take --region 1280x720+80+60 [--kind release]
# inspect ./take/check/contact-sheet.png, tweak with `video cut ./take --margin 0.4s` if needed, then:
bunx @timmo001/groundwork-pages video render ./take/page.html -o ./take/out.mp4
```

On Linux/Hyprland, `video perform` records one steady-frame-rate take with `gpu-screen-recorder` (cursor hidden), logs pointer positions from Hyprland and clicks, scrolls and keys from `/dev/input/event*` (no root; `--keys shortcuts` is the default, so plain typing and password fields are never logged), cuts still stretches and silence with `auto-editor` (ignoring the Hyprland bar clock), maps the events onto the cut, scaffolds `page.html` (flat for `technical`, `frame` for `release`) and runs `video check` for a contact sheet before rendering.

- `<gw-video-stage duration="...">` exposes `window.renderAt(t)`, `window.videoDuration` and `window.videoKeyframes` automatically, and calls `window.onVideoFrame(t)` for custom per-frame hooks. Draw state as a function of `t`, with `window.gwVideo.tween` and `ease` along the motion token curves. Render user or benchmark data with `textContent`, never raw HTML.
- Always run `video check` and look at `contact-sheet.png` before encoding. The sheet is titled with the video's name and length and shows each key frame with its time and moment name, so it can be shared as frames from that video. Fix overflow, clipping (including text an `overflow: hidden` container cuts off), overlaps, floor font size, axis collisions or blank frames first.
- `video render` runs `check`, steps `renderAt(t)` on a stopped Playwright clock, and encodes H.264 MP4 (`yuv420p`, CRF 18, `+faststart`, silent).

## Defaults

- **Kind**: technical by default (straight to the data, real footage, flat and readable, no title or end card). Reserve camera moves, brand end cards and music for release pieces. A release piece can put its recording in a framed window (`frame` on `gw-video-clip`: a rounded window on a calm dark canvas, off by default; technical videos stay flat).
- **Looping clip** (for a docs page or website): silent, no title or end card, a real capture whose last frame runs back into the first, under 5 MB. Set `loop` on `<gw-video-stage>`: `video check` fails when the first frame and the state at the full duration differ, and `video render` warns over 5 MB. Embed with `<video src="clip.mp4" autoplay muted loop playsinline>`.
- **Stage and rate**: `1920x1080` (16:9) for pull requests, the Inbox and docs, `1080x1350` (4:5, `--size portrait`) for a feed, `1080x1920` (9:16, `--size vertical`) for stories. `60 fps` for motion (`30 fps` is fine for still-heavy pieces). With no `--size`, the stage's own size is used.
- **Type and theme**: `--gw-font-size-multiplier: 1.3`, `--gw-font-size-s` floor (no `xs` for row data), the app's own Groundwork theme or Glazing dark by default; `--mode` takes `dark`, `darker` or `light`.
- **A/B layout**: side by side (equal panes, same crop, one clock) for runs and a page loading; sequence in the same frame for an interaction; split wipe for a static visual change.
- **Pointing**: short sentence-case caption on a solid Groundwork surface, large cursor with the clicks and key caps shown, and at most one highlight box for 1 to 2 s around the area that proves the result (the count that stays at one, the passing test line). Never highlight a change the viewer can already see, such as a jump: a plain A/B shows it.
- **Timing sweeps**: only when the race is the point: constant speed with the multiplier on screen, `1:1` under ~2 s, axis max a whole multiple of the tick step.
- **Sound**: silent by default; pull requests always silent.
- **Delivery**: H.264 MP4 with `+faststart`, under 10 MB for GitHub's free limit (5 MB for a looping clip). Attach to the pull request or Plannotator Inbox message, and keep a note of any third-party asset's source and license beside it.

## Avoid

- A video of something a picture shows, or a timing chart that is only a chart.
- Two videos, or two views, of one change.
- Opening on page controls, navigation chrome, title cards, logo stings, build times or extra badges on technical videos.
- Raw captures with browser tabs, 4K frames or long unedited tours; size and crop first.
- Animated zoom, 3D perspective tilt or shallow depth-of-field blur over real UI.
- Generated footage standing in for product UI, real data or benchmark results (prefer real capture, then licensed assets, then code-drawn art, then generated only when nothing real fits).
- Shipping a render without inspecting its contact sheet.
- Fake window buttons, decorative bars or gradients around a framed recording.
- A highlight, ghost or marker on a change that's already plain to see.
