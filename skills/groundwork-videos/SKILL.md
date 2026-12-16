---
name: groundwork-videos
description: Decide when a video beats text or screenshots, and scaffold, check and render a Groundwork MP4 with groundwork-pages video. Use when showing motion, a multi-step flow, an A/B timing or benchmark comparison, or a new interface in a pull request, Plannotator Inbox thread, report or release update, or when offering a video in a closing question.
---

# Groundwork videos

Make short, readable videos using real Groundwork tokens, themes and components, rendered frame by frame to H.264 MP4 with `@timmo001/groundwork-pages`. Everything here is guidance rather than a hard rule: treat these as defaults and adjust when the subject calls for it. The full standard is the [Videos](https://groundwork.timmo.dev/workflow/presenting/videos) page; read it through the `docs-groundwork` MCP server (`get_page`) when something here isn't enough.

## 1. Decide whether a video beats a still

Prefer a video when the change involves:

- **Motion or position**: a cursor moving, a drag, a layout sliding.
- **A sequence of states**: several steps that would otherwise take a wall of screenshots.
- **A stack of related changes or a variant matrix**: one clip stepping through related changes (with A and B in one frame) or variants (languages, themes, devices, sources) instead of separate clips or walls of images.
- **Speed or size compared**: a before/after benchmark or timed A/B run.
- **A new interface**: something the reader cannot picture from text alone.

Stay with still screenshots or a `gw-compare` page (`groundwork-pages`) for a single wording or layout check, pixel-level checks, text that must be read closely (logs, code, truncation) or static error and empty states, and plain text for internal, config or API changes. When offering a video unprompted at the end of a task, put it in the closing question alongside the other evidence and render it only if the reader asks for it.

## 2. Measure and capture cleanly

- Measure both sides of an A/B the same way, from identical runs (for agent work, exported sessions), in real seconds or milliseconds rather than percentages alone. Never pair a real run against an estimate.
- Size or crop the app or page before recording (browser zoom or text size) and keep that scale fixed. Do not rely on animated zoom inside the video.
- For signed-in app clips, record the real app and play it inside a `<video>` element seeked from `renderAt(t)`. For terminal runs, record with `termctrl` and export without its branded footer.

## 3. Scaffold, check and render

Work in a scratch folder, then:

```sh
bunx @timmo001/groundwork-pages video new <folder>
# edit <folder>/page.html (uses <gw-video-stage> and Groundwork video elements)
bunx @timmo001/groundwork-pages video check <folder>/page.html -o <folder>/check
bunx @timmo001/groundwork-pages video render <folder>/page.html -o <folder>/out.mp4 --fps 60 --size 1920x1080 --theme glazing --mode dark
```

- `video new` scaffolds a video page wired to Groundwork's themes and custom elements (`gw-video-stage`, `gw-video-caption`, `gw-video-highlight`, `gw-video-cursor`, `gw-video-keys`, `gw-video-ab`, `gw-video-clip`, `gw-timing-sweep`).
- `<gw-video-stage duration="...">` exposes `window.renderAt(t)`, `window.videoDuration` and `window.videoKeyframes` automatically, and calls `window.onVideoFrame(t)` for custom per-frame hooks. Render user or benchmark data with `textContent`, never raw HTML.
- Always run `video check` and look at `contact-sheet.png` before encoding. Fix overflow, clipping, overlaps, floor font size, axis collisions or blank frames first.
- `video render` runs `check`, steps `renderAt(t)` on a stopped Playwright clock, and encodes H.264 MP4 (`yuv420p`, CRF 18, `+faststart`, silent).

## Defaults

- **Kind**: technical by default (straight to the data, real footage, flat and readable, no title or end card). Reserve camera moves, brand end cards and music for release pieces.
- **Stage and rate**: `1920x1080`, `60 fps` for sweeps and motion (`30 fps` is fine for still-heavy pieces).
- **Type and theme**: `--gw-font-size-multiplier: 1.3`, `--gw-font-size-s` floor (no `xs` for row data), the app's own Groundwork theme or Glazing dark by default.
- **Timing sweeps**: constant speed with the multiplier on screen (`20x`), `1:1` real time when under ~2 s, playhead fades out ~200 ms after the sweep, axis max a whole multiple of the tick step.
- **A/B layout**: side by side (equal panes, same crop, one clock) for timings and runs; sequence in the same frame for an interaction; split wipe for a static visual change.
- **Pointing**: short sentence-case bottom caption on a solid Groundwork surface, one highlight box for 1 to 2 s, large cursor with key caps for shortcuts.
- **Sound**: silent by default; pull requests always silent.
- **Delivery**: H.264 MP4 with `+faststart`, under 10 MB for GitHub's free limit. Attach to the pull request or Plannotator Inbox message, and keep a note of any third-party asset's source and license beside it.

## Avoid

- Opening on page controls, navigation chrome, title cards, logo stings, build times or extra badges on technical videos.
- Raw captures with browser tabs, 4K frames or long unedited tours; size and crop first.
- Animated zoom, 3D perspective tilt or shallow depth-of-field blur over real UI.
- Generated footage standing in for product UI, real data or benchmark results (prefer real capture, then licensed assets, then code-drawn art, then generated only when nothing real fits).
- Shipping a render without inspecting its contact sheet.
