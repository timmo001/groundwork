/**
 * Pre-encode key frame check and contact sheet generator for Groundwork videos.
 * Renders each declared key frame as a PNG, audits the live DOM and rendered
 * pixels (overflow, clipping, overlaps, floor font size, axis multiples, blank
 * frames and duration), and writes a Groundwork-styled contact sheet.
 *
 * @module
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { Browser, Page } from "playwright-core";

import { openVideoPage } from "./video-browser.ts";
import type {} from "./video-clock.ts";
import type {} from "./video-elements.ts";
import {
  isAxisValid,
  type VideoKeyframe,
  type VideoMode,
  type VideoSize,
} from "./video-sweep.ts";

/** One finding produced by `checkVideoPage`. */
export interface VideoCheckIssue {
  readonly severity: "error" | "warning";
  readonly kind:
    | "overflow"
    | "clipped"
    | "overlap"
    | "font-size"
    | "axis"
    | "blank"
    | "duration"
    | "loop"
    | "runtime";
  readonly frame?: string | undefined;
  readonly message: string;
}

/** One captured key frame written to disk. */
export interface KeyframeCapture {
  readonly time: number;
  readonly label: string;
  readonly path: string;
  readonly issues: readonly VideoCheckIssue[];
}

/** Full result of `checkVideoPage`. */
export interface VideoCheckResult {
  readonly duration: number;
  readonly size: VideoSize;
  readonly outDir: string;
  readonly contactSheetPath: string;
  /** Whether the stage is marked `loop`, so render holds it to the 5 MB budget. */
  readonly loop: boolean;
  readonly frames: readonly KeyframeCapture[];
  readonly errors: readonly VideoCheckIssue[];
  readonly warnings: readonly VideoCheckIssue[];
}

/** Options for `checkVideoPage`. */
export interface CheckVideoOptions {
  readonly html: string;
  readonly baseDir?: string | undefined;
  readonly outDir: string;
  readonly size?: VideoSize | undefined;
  readonly theme?: string | undefined;
  readonly mode?: VideoMode | undefined;
  /** JSON the page reads as `window.videoData`. */
  readonly data?: unknown;
  /** Duration warning threshold in seconds. Defaults to `120`. */
  readonly maxDuration?: number | undefined;
  readonly executablePath?: string | undefined;
  /** The video's name for the contact sheet title, such as its file name. */
  readonly name?: string | undefined;
}

interface RawFrameAudit {
  readonly issues: readonly {
    readonly kind: VideoCheckIssue["kind"];
    readonly message: string;
  }[];
  readonly axes: readonly {
    readonly heading: string;
    readonly max: number;
    readonly step: number;
  }[];
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "frame";

/** Runs inside Chromium at a single rendered key frame to audit layout & text. */
const auditFrameInPage = async (
  page: Page,
  size: VideoSize,
): Promise<RawFrameAudit> =>
  page.evaluate(({ width, height }) => {
    const issues: {
      kind:
        | "overflow"
        | "clipped"
        | "overlap"
        | "font-size"
        | "axis"
        | "blank"
        | "duration"
        | "runtime";
      message: string;
    }[] = [];

    const axes: { heading: string; max: number; step: number }[] = [];

    const stage = document.querySelector("gw-video-stage");

    const stageRect =
      stage !== null
        ? stage.getBoundingClientRect()
        : new DOMRect(0, 0, width, height);

    // Measure the resolved floor font size (`--gw-font-size-s`) on the stage
    const probe = document.createElement("span");

    probe.style.position = "fixed";
    probe.style.visibility = "hidden";
    probe.style.fontSize = "var(--gw-font-size-s)";
    probe.textContent = "M";
    (stage ?? document.body).append(probe);

    const floorPx = Number.parseFloat(getComputedStyle(probe).fontSize) || 14;

    probe.remove();

    // The element's parent in the flat tree: its slot, its parent, or the
    // host of the shadow root it sits in
    const flatParent = (el: Element): Element | null => {
      if (el.assignedSlot !== null) return el.assignedSlot;

      if (el.parentElement !== null) return el.parentElement;

      const root = el.getRootNode();

      return root instanceof ShadowRoot ? root.host : null;
    };

    // Visible as drawn: no ancestor is hidden, `display: none` or faded out,
    // so text inside a faded-out scene doesn't count
    const isVisible = (el: Element): boolean => {
      let opacity = 1;

      for (
        let node: Element | null = el;
        node !== null;
        node = flatParent(node)
      ) {
        if (node.hasAttribute("hidden")) return false;

        const style = getComputedStyle(node);

        if (style.display === "none") return false;

        if (node === el && style.visibility !== "visible") return false;

        opacity *= Number.parseFloat(style.opacity);

        if (opacity <= 0.05) return false;
      }

      const rect = el.getBoundingClientRect();

      return rect.width > 0.5 && rect.height > 0.5;
    };

    const clips = (value: string) =>
      value === "hidden" ||
      value === "clip" ||
      value === "scroll" ||
      value === "auto";

    // The nearest ancestors that clip their content, other than the stage
    // itself, whose bounds the overflow check already covers
    const clippingAncestors = (el: Element): Element[] => {
      const found: Element[] = [];

      for (
        let node = flatParent(el);
        node !== null && node !== stage;
        node = flatParent(node)
      ) {
        const root = node.getRootNode();

        if (root instanceof ShadowRoot && root.host === stage) continue;

        const style = getComputedStyle(node);

        if (clips(style.overflowX) || clips(style.overflowY)) found.push(node);
      }

      return found;
    };

    const rectsOverlap = (a: DOMRect, b: DOMRect, pad = 1): boolean =>
      a.left < b.right - pad &&
      a.right > b.left + pad &&
      a.top < b.bottom - pad &&
      a.bottom > b.top + pad;

    const hasDirectText = (el: Element): string => {
      let text = "";

      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          text += node.textContent ?? "";
        }
      }

      return text.trim();
    };

    const describeEl = (el: Element, text: string): string => {
      const tag = el.localName;
      const snippet = text.length > 36 ? `${text.slice(0, 33)}...` : text;

      return snippet ? `<${tag}> "${snippet}"` : `<${tag}>`;
    };

    const allElements: Element[] = [];

    const walk = (root: ParentNode) => {
      for (const child of root.children) {
        allElements.push(child);

        if (child.shadowRoot !== null) walk(child.shadowRoot);

        walk(child);
      }
    };

    walk(stage ?? document.body);

    const captions: DOMRect[] = [];
    const keysOverlays: DOMRect[] = [];

    for (const el of allElements) {
      if (el.localName === "gw-timing-sweep") {
        axes.push({
          heading: el.getAttribute("heading") || "gw-timing-sweep",
          max: Number(el.getAttribute("max") ?? 60),
          step: Number(el.getAttribute("step") ?? 15),
        });

        // Check playhead vs callout, label vs bar, and tick collisions inside shadow root
        const sr = el.shadowRoot;

        if (sr !== null) {
          const playheads = [
            ...sr.querySelectorAll("[data-gw-playhead]"),
          ].flatMap((node) =>
            isVisible(node) ? [node.getBoundingClientRect()] : [],
          );

          const callouts = [
            ...sr.querySelectorAll("[data-gw-callout]"),
          ].flatMap((node) =>
            isVisible(node)
              ? [
                  {
                    text: node.textContent?.trim() ?? "",
                    rect: node.getBoundingClientRect(),
                  },
                ]
              : [],
          );

          for (const ph of playheads) {
            for (const callout of callouts) {
              if (rectsOverlap(ph, callout.rect, 0)) {
                issues.push({
                  kind: "overlap",
                  message: `playhead overlaps callout "${callout.text}"`,
                });
              }
            }
          }

          for (const row of sr.querySelectorAll(".row")) {
            const label = row.querySelector('[data-gw-col="label"]');
            const track = row.querySelector('[data-gw-col="track"]');
            const val = row.querySelector('[data-gw-col="value"]');

            if (label && track && isVisible(label) && isVisible(track)) {
              if (
                rectsOverlap(
                  label.getBoundingClientRect(),
                  track.getBoundingClientRect(),
                  0,
                )
              ) {
                issues.push({
                  kind: "overlap",
                  message: `label "${label.textContent?.trim() ?? ""}" overlaps bar track`,
                });
              }
            }

            if (track && val && isVisible(track) && isVisible(val)) {
              if (
                rectsOverlap(
                  track.getBoundingClientRect(),
                  val.getBoundingClientRect(),
                  0,
                )
              ) {
                issues.push({
                  kind: "overlap",
                  message: `bar track overlaps value "${val.textContent?.trim() ?? ""}"`,
                });
              }
            }
          }

          const ticks = [...sr.querySelectorAll("[data-gw-tick]")]
            .flatMap((node) =>
              isVisible(node)
                ? [
                    {
                      text: node.textContent?.trim() ?? "",
                      rect: node.getBoundingClientRect(),
                    },
                  ]
                : [],
            )
            .toSorted((a, b) => a.rect.left - b.rect.left);

          for (let i = 0; i < ticks.length - 1; i += 1) {
            const a = ticks[i];
            const b = ticks[i + 1];

            if (a && b && a.rect.right > b.rect.left - 2) {
              issues.push({
                kind: "overlap",
                message: `axis ticks "${a.text}" and "${b.text}" collide`,
              });
            }
          }
        }
      }

      if (!isVisible(el)) continue;

      if (el.localName === "gw-video-caption" && el.shadowRoot !== null) {
        const box = el.shadowRoot.querySelector(".caption");

        if (box !== null && isVisible(box)) {
          captions.push(box.getBoundingClientRect());
        }
      }

      if (el.localName === "gw-video-keys" && el.shadowRoot !== null) {
        const box = el.shadowRoot.querySelector(".container");

        if (box !== null && isVisible(box)) {
          keysOverlays.push(box.getBoundingClientRect());
        }
      }

      const text = hasDirectText(el);

      if (text === "") continue;

      if (el.getAttribute("aria-hidden") === "true") continue;

      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();

      // 1. Frame overflow check
      if (
        rect.left < stageRect.left - 1 ||
        rect.top < stageRect.top - 1 ||
        rect.right > stageRect.right + 1 ||
        rect.bottom > stageRect.bottom + 1
      ) {
        issues.push({
          kind: "overflow",
          message: `${describeEl(el, text)} overflows stage bounds (${Math.round(rect.left)},${Math.round(rect.top)}..${Math.round(rect.right)},${Math.round(rect.bottom)} vs ${Math.round(stageRect.width)}x${Math.round(stageRect.height)})`,
        });
      }

      // 2. Column / box clipping check
      const clipsX =
        style.overflowX === "hidden" ||
        style.overflowX === "clip" ||
        style.overflowX === "scroll" ||
        style.overflowX === "auto";

      const clipsY =
        style.overflowY === "hidden" ||
        style.overflowY === "clip" ||
        style.overflowY === "scroll" ||
        style.overflowY === "auto";

      if (clipsX && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) {
        issues.push({
          kind: "clipped",
          message: `${describeEl(el, text)} is horizontally clipped (${el.scrollWidth}px > ${el.clientWidth}px)`,
        });
      }

      if (
        clipsY &&
        el.clientHeight > 0 &&
        el.scrollHeight > el.clientHeight + 2
      ) {
        issues.push({
          kind: "clipped",
          message: `${describeEl(el, text)} is vertically clipped (${el.scrollHeight}px > ${el.clientHeight}px)`,
        });
      }

      // 2a. Text cut off by a container with overflow hidden around it
      for (const clipper of clippingAncestors(el)) {
        const box = clipper.getBoundingClientRect();
        const clipStyle = getComputedStyle(clipper);

        const cutX =
          clips(clipStyle.overflowX) &&
          (rect.left < box.left - 2 || rect.right > box.right + 2);

        const cutY =
          clips(clipStyle.overflowY) &&
          (rect.top < box.top - 2 || rect.bottom > box.bottom + 2);

        if (cutX || cutY) {
          issues.push({
            kind: "clipped",
            message: `${describeEl(el, text)} is cut off by <${clipper.localName}>${clipper.className ? `.${String(clipper.className).split(" ")[0]}` : ""} (overflow ${cutX ? "x" : "y"})`,
          });

          break;
        }
      }

      // 2b. Monospace / code labels should not wrap across lines
      const isMonoLabel =
        el.localName === "code" ||
        el.classList.contains("sublabel-text") ||
        el.hasAttribute("data-gw-mono");

      if (isMonoLabel) {
        const lineHeight = Number.parseFloat(style.lineHeight);

        if (
          Number.isFinite(lineHeight) &&
          lineHeight > 0 &&
          rect.height > lineHeight * 1.45
        ) {
          issues.push({
            kind: "clipped",
            message: `${describeEl(el, text)} wraps across lines (${Math.round(rect.height)}px tall); widen label-width or shorten the label`,
          });
        }
      }

      // 3. Floor font size check
      const fontSize = Number.parseFloat(style.fontSize);

      if (Number.isFinite(fontSize) && fontSize < floorPx - 0.5) {
        issues.push({
          kind: "font-size",
          message: `${describeEl(el, text)} is ${fontSize.toFixed(1)}px, below floor ${floorPx.toFixed(1)}px (--gw-font-size-s)`,
        });
      }
    }

    // Check caption vs keys overlap
    for (const cap of captions) {
      for (const keys of keysOverlays) {
        if (rectsOverlap(cap, keys, 0)) {
          issues.push({
            kind: "overlap",
            message: "caption overlaps key-cap overlay",
          });
        }
      }
    }

    return { issues, axes };
  }, size);

/**
 * Checks whether a PNG frame is effectively blank (over 99.5% identical to the
 * top-left corner pixel) by sampling it on a small canvas inside Chromium.
 */
const isBlankPng = async (
  helperPage: Page,
  pngBase64: string,
): Promise<boolean> =>
  helperPage.evaluate(async (b64) => {
    const img = new Image();

    img.src = `data:image/png;base64,${b64}`;
    await img.decode();

    const canvas = document.createElement("canvas");
    const w = 96;
    const h = 54;

    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext("2d");

    if (ctx === null) return false;

    ctx.drawImage(img, 0, 0, w, h);

    const data = ctx.getImageData(0, 0, w, h).data;
    const r0 = data[0] ?? 0;
    const g0 = data[1] ?? 0;
    const b0 = data[2] ?? 0;
    const total = w * h;
    let diff = 0;

    for (let i = 0; i < data.length; i += 4) {
      const dr = Math.abs((data[i] ?? 0) - r0);
      const dg = Math.abs((data[i + 1] ?? 0) - g0);
      const db = Math.abs((data[i + 2] ?? 0) - b0);

      if (dr + dg + db > 12) diff += 1;
    }

    return diff / total < 0.005;
  }, pngBase64);

const loopFirstLabel = "loop first frame";
const loopEndLabel = "loop end (runs back to first)";

/** Share of differing pixels two frames may have and still count as a closed loop. */
const loopTolerance = 0.01;

/**
 * The share of pixels that differ between two PNG frames, compared on a small
 * canvas inside Chromium.
 */
const pngDifference = async (
  helperPage: Page,
  firstBase64: string,
  secondBase64: string,
): Promise<number> =>
  helperPage.evaluate(
    async ([first, second]) => {
      const w = 192;
      const h = 108;

      const read = async (b64: string) => {
        const img = new Image();

        img.src = `data:image/png;base64,${b64}`;
        await img.decode();

        const canvas = document.createElement("canvas");

        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        if (ctx === null) return new Uint8ClampedArray(w * h * 4);

        ctx.drawImage(img, 0, 0, w, h);

        return ctx.getImageData(0, 0, w, h).data;
      };

      const a = await read(first ?? "");
      const b = await read(second ?? "");
      let diff = 0;

      for (let i = 0; i < a.length; i += 4) {
        const sum =
          Math.abs((a[i] ?? 0) - (b[i] ?? 0)) +
          Math.abs((a[i + 1] ?? 0) - (b[i + 1] ?? 0)) +
          Math.abs((a[i + 2] ?? 0) - (b[i + 2] ?? 0));

        if (sum > 24) diff += 1;
      }

      return diff / (w * h);
    },
    [firstBase64, secondBase64] as const,
  );

/** Renders a contact sheet PNG of all captured key frames using Chromium. */
const renderContactSheet = async (
  browser: Browser,
  frames: readonly {
    readonly time: number;
    readonly label: string;
    readonly base64: string;
    readonly errorCount: number;
  }[],
  outPath: string,
  size: VideoSize,
  title: { readonly name: string; readonly duration: number },
): Promise<void> => {
  const columns =
    frames.length <= 2
      ? Math.max(1, frames.length)
      : frames.length <= 4
        ? 2
        : 3;

  const rows = Math.max(1, Math.ceil(frames.length / columns));
  const cellW = 640;
  const imgH = Math.round((cellW * size.height) / size.width);
  const cellH = imgH + 48;
  const pad = 24;
  const gap = 20;
  const headH = 72;
  const sheetW = pad * 2 + columns * cellW + (columns - 1) * gap;
  const sheetH = pad * 2 + headH + rows * cellH + (rows - 1) * gap;

  const context = await browser.newContext({
    viewport: { width: sheetW, height: sheetH },
    deviceScaleFactor: 1,
    colorScheme: "dark",
  });

  try {
    const sheetPage = await context.newPage();

    await sheetPage.setContent(
      `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; }
            body {
              margin: 0;
              padding: ${pad}px;
              background: #111317;
              color: #e8ecf2;
              font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
            }
            header {
              height: ${headH}px;
            }
            h1 {
              margin: 0 0 6px;
              font-size: 22px;
              font-weight: 600;
            }
            header p {
              margin: 0;
              font-size: 14px;
              color: #9aa5b5;
            }
            .grid {
              display: grid;
              grid-template-columns: repeat(${columns}, ${cellW}px);
              gap: ${gap}px;
            }
            .card {
              display: flex;
              flex-direction: column;
              background: #1b1f26;
              border: 1px solid #303744;
              border-radius: 10px;
              overflow: hidden;
            }
            .card.fail { border-color: #e5534b; }
            img {
              display: block;
              width: ${cellW}px;
              height: ${imgH}px;
              object-fit: contain;
              background: #0d1014;
            }
            .meta {
              display: flex;
              align-items: center;
              justify-content: space-between;
              height: 48px;
              padding: 0 14px;
              font-size: 14px;
              font-weight: 600;
            }
            .time {
              font-variant-numeric: tabular-nums;
              color: #9aa5b5;
            }
            .badge {
              padding: 2px 10px;
              border-radius: 999px;
              font-size: 12px;
              background: #1f4d36;
              color: #7ee787;
            }
            .card.fail .badge {
              background: #5a1e1e;
              color: #ff9492;
            }
          </style>
        </head>
        <body>
          <header><h1 id="title"></h1><p id="subtitle"></p></header>
          <div class="grid" id="grid"></div>
        </body>
      </html>`,
      { waitUntil: "load" },
    );

    await sheetPage.evaluate(
      ({ items, title }) => {
        const grid = document.getElementById("grid");
        const heading = document.getElementById("title");
        const subtitle = document.getElementById("subtitle");

        if (grid === null || heading === null || subtitle === null) return;

        heading.textContent = `Frames from the video ${title.name}`;
        subtitle.textContent = `${title.duration.toFixed(1)} s long. Each frame is the video at the time shown, named for its moment.`;

        for (const item of items) {
          const card = document.createElement("div");

          card.className = item.errorCount > 0 ? "card fail" : "card";

          const img = document.createElement("img");

          img.src = `data:image/png;base64,${item.base64}`;
          card.append(img);

          const meta = document.createElement("div");

          meta.className = "meta";

          const label = document.createElement("span");

          label.textContent = item.label;

          const right = document.createElement("span");

          right.style.display = "inline-flex";
          right.style.gap = "10px";
          right.style.alignItems = "center";

          const time = document.createElement("span");

          time.className = "time";
          time.textContent = `${item.time.toFixed(2)}s`;

          const badge = document.createElement("span");

          badge.className = "badge";
          badge.textContent =
            item.errorCount > 0 ? `${item.errorCount} err` : "OK";

          right.append(time, badge);
          meta.append(label, right);
          card.append(meta);
          grid.append(card);
        }
      },
      { items: frames, title },
    );

    await sheetPage.screenshot({ path: outPath, type: "png" });
  } finally {
    await context.close();
  }
};

/**
 * Runs the pre-encode check on an already-open video session, writing key frame
 * PNGs and `contact-sheet.png` to `outDir`.
 */
export const checkOpenVideoSession = async (
  browser: Browser,
  page: Page,
  options: {
    readonly outDir: string;
    readonly size: VideoSize;
    readonly maxDuration?: number | undefined;
    /** The video's name for the contact sheet title. Defaults to the page's title. */
    readonly name?: string | undefined;
  },
): Promise<VideoCheckResult> => {
  await mkdir(options.outDir, { recursive: true });

  const errors: VideoCheckIssue[] = [];
  const warnings: VideoCheckIssue[] = [];

  const meta = await page.evaluate(() => {
    const stage = document.querySelector("gw-video-stage");
    const hasRenderAt = window.renderAt !== undefined;

    const duration =
      window.videoDuration !== undefined
        ? window.videoDuration
        : stage !== null
          ? stage.duration
          : 0;

    const keyframes: readonly VideoKeyframe[] =
      window.videoKeyframes !== undefined
        ? [...window.videoKeyframes]
        : stage !== null
          ? [...stage.getKeyframes()]
          : [];

    const loop = stage !== null && stage.hasAttribute("loop");

    return { hasRenderAt, duration, keyframes, loop, title: document.title };
  });

  if (!meta.hasRenderAt) {
    errors.push({
      severity: "error",
      kind: "runtime",
      message:
        "Video page does not expose window.renderAt(t). Wrap the page in <gw-video-stage> or define window.renderAt(t).",
    });
  }

  if (!Number.isFinite(meta.duration) || meta.duration <= 0) {
    errors.push({
      severity: "error",
      kind: "duration",
      message: `Video duration must be a positive number of seconds (got ${String(meta.duration)}).`,
    });
  } else {
    const maxDuration = options.maxDuration ?? 120;

    if (meta.duration > maxDuration) {
      warnings.push({
        severity: "warning",
        kind: "duration",
        message: `Video duration is ${meta.duration.toFixed(1)}s, over the ${maxDuration}s budget.`,
      });
    }
  }

  const baseKeyframes: readonly VideoKeyframe[] =
    meta.keyframes.length > 0
      ? meta.keyframes
      : meta.duration > 0
        ? [
            { time: Number((meta.duration * 0.25).toFixed(3)), label: "early" },
            { time: Number((meta.duration * 0.5).toFixed(3)), label: "mid" },
            {
              time: Number(Math.max(0, meta.duration - 0.1).toFixed(3)),
              label: "end-hold",
            },
          ]
        : [{ time: 0, label: "frame" }];

  // A loop's first frame and the state at its full duration have to match,
  // so the last frame runs back into the first without a jump
  const keyframes: readonly VideoKeyframe[] =
    meta.loop && meta.duration > 0
      ? [
          { time: 0, label: loopFirstLabel },
          ...baseKeyframes.filter(
            (kf) => kf.time > 0 && kf.time < meta.duration,
          ),
          { time: meta.duration, label: loopEndLabel },
        ]
      : baseKeyframes;

  const helperContext = await browser.newContext({
    viewport: { width: 128, height: 128 },
  });

  const helperPage = await helperContext.newPage();

  const captures: KeyframeCapture[] = [];

  const sheetItems: {
    readonly time: number;
    readonly label: string;
    readonly base64: string;
    readonly errorCount: number;
  }[] = [];

  const checkedAxes = new Set<string>();

  let loopFirst: string | undefined;
  let loopEnd: string | undefined;

  try {
    for (let i = 0; i < keyframes.length; i += 1) {
      const kf = keyframes[i];

      if (kf === undefined) continue;

      if (meta.hasRenderAt) {
        await page.evaluate(async (t) => {
          await window.renderAt?.(t);
        }, kf.time);
      }

      const fileName = `${String(i + 1).padStart(2, "0")}-${slugify(kf.label)}-${kf.time.toFixed(2)}s.png`;
      const framePath = join(options.outDir, fileName);
      const buffer = await page.screenshot({ path: framePath, type: "png" });
      const base64 = buffer.toString("base64");

      const frameIssues: VideoCheckIssue[] = [];
      const audit = await auditFrameInPage(page, options.size);

      for (const axis of audit.axes) {
        const key = `${axis.heading}:${axis.max}:${axis.step}`;

        if (checkedAxes.has(key)) continue;

        checkedAxes.add(key);

        if (!isAxisValid(axis.max, axis.step)) {
          const issue: VideoCheckIssue = {
            severity: "error",
            kind: "axis",
            frame: kf.label,
            message: `${axis.heading}: axis max (${axis.max}) is not a whole multiple of tick step (${axis.step})`,
          };

          frameIssues.push(issue);
          errors.push(issue);
        }
      }

      for (const rawIssue of audit.issues) {
        const issue: VideoCheckIssue = {
          severity: "error",
          kind: rawIssue.kind,
          frame: kf.label,
          message: rawIssue.message,
        };

        frameIssues.push(issue);
        errors.push(issue);
      }

      if (await isBlankPng(helperPage, base64)) {
        const issue: VideoCheckIssue = {
          severity: "error",
          kind: "blank",
          frame: kf.label,
          message: `frame at ${kf.time.toFixed(2)}s (${kf.label}) is blank`,
        };

        frameIssues.push(issue);
        errors.push(issue);
      }

      captures.push({
        time: kf.time,
        label: kf.label,
        path: framePath,
        issues: frameIssues,
      });

      sheetItems.push({
        time: kf.time,
        label: kf.label,
        base64,
        errorCount: frameIssues.filter((item) => item.severity === "error")
          .length,
      });

      if (kf.label === loopFirstLabel) loopFirst = base64;

      if (kf.label === loopEndLabel) loopEnd = base64;
    }

    if (loopFirst !== undefined && loopEnd !== undefined) {
      const changed = await pngDifference(helperPage, loopFirst, loopEnd);

      if (changed > loopTolerance) {
        errors.push({
          severity: "error",
          kind: "loop",
          frame: loopEndLabel,
          message: `loop does not close: ${(changed * 100).toFixed(1)}% of the frame differs between the first frame and the state at ${meta.duration.toFixed(2)}s. End on the state the video starts in, so the last frame runs back into the first.`,
        });
      }
    }
  } finally {
    await helperContext.close();
  }

  const contactSheetPath = join(options.outDir, "contact-sheet.png");

  await renderContactSheet(
    browser,
    sheetItems,
    contactSheetPath,
    options.size,
    {
      name:
        options.name ??
        (meta.title.trim() === "" ? "video" : meta.title.trim()),
      duration: meta.duration,
    },
  );

  return {
    duration: meta.duration,
    size: options.size,
    outDir: options.outDir,
    contactSheetPath,
    loop: meta.loop,
    frames: captures,
    errors,
    warnings,
  };
};

/**
 * Opens a video page in headless Chromium, runs all key frame checks, saves
 * the key frame PNGs and contact sheet, and closes Chromium cleanly.
 */
export const checkVideoPage = async (
  options: CheckVideoOptions,
): Promise<VideoCheckResult> => {
  const size = options.size ?? { width: 1920, height: 1080 };

  const session = await openVideoPage({
    html: options.html,
    baseDir: options.baseDir,
    size,
    theme: options.theme,
    mode: options.mode,
    data: options.data,
    executablePath: options.executablePath,
  });

  try {
    return await checkOpenVideoSession(session.browser, session.page, {
      outDir: options.outDir,
      size,
      maxDuration: options.maxDuration,
      name: options.name,
    });
  } finally {
    await session.close();
  }
};
