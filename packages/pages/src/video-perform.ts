/**
 * End-to-end perform workflow for `groundwork-pages video perform`:
 * 1. Guides the performer through a 3 to 5 step shot list while recording one
 *    steady-frame-rate take with `gpu-screen-recorder` (cursor hidden) and
 *    logging pointer, click, scroll and privacy-filtered key events.
 * 2. On stop, cuts still stretches (and silence when audio is enabled) with
 *    `auto-editor`, ignoring the Hyprland bar clock, exports its `v3` timeline
 *    and maps the logged events onto the cut video.
 * 3. Scaffolds a Groundwork video `page.html` and runs `video check` so the
 *    performer sees a contact sheet before `video render`.
 *
 * @module
 */
import { existsSync, readdirSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";

import { checkVideoPage, type VideoCheckResult } from "./video-check.ts";
import { isSensitiveWindow, startEvdevReader } from "./video-perform-evdev.ts";
import {
  finishStepPrompt,
  monitorLogicalRect,
  parseRegion,
  queryActiveWindow,
  queryCursorPos,
  queryMonitors,
  requireHyprland,
  resolvePromptMode,
  showStepPrompt,
} from "./video-perform-hyprland.ts";
import {
  buildPerformPageHtml,
  computeMotionRegion,
  mapEventsToStage,
  parseAutoEditorTimeline,
} from "./video-perform-timeline.ts";
import {
  formatEventsJsonl,
  parseAutoEditorTimelineText,
  parseEventsJsonl,
  parseFfprobeJson,
  parseShotListText,
  parseTakeMetaText,
  type CaptureRect,
  type KeptSegment,
  type KeyLogMode,
  type MonitorInfo,
  type PerformEvent,
  type PerformKind,
  type PerformTakeMeta,
  type PromptMode,
  type ShotList,
  type VideoProbeInfo,
} from "./video-perform-types.ts";
import { parseSize, type VideoMode, type VideoSize } from "./video-sweep.ts";

/** Options for `performVideo` (full record + cut + scaffold + check). */
export interface PerformVideoOptions {
  readonly shotListPath: string;
  readonly outDir: string;
  readonly kind?: PerformKind | undefined;
  readonly monitor?: string | undefined;
  readonly region?: string | undefined;
  readonly fps?: number | undefined;
  readonly size?: string | undefined;
  readonly theme?: string | undefined;
  readonly mode?: VideoMode | undefined;
  readonly audio?: string | undefined;
  readonly keys?: KeyLogMode | undefined;
  readonly prompt?: PromptMode | undefined;
  /** Optional fixed recording duration in seconds (for scripted or synthetic takes). */
  readonly duration?: number | undefined;
  /** Auto-editor margin around active motion (e.g. `0.35s`). */
  readonly margin?: string | undefined;
  /** Auto-editor motion threshold (default `0.015`). */
  readonly threshold?: number | undefined;
}

/** Options for `cutPerformTake` (re-cut, remap, scaffold and check an existing take). */
export interface CutPerformTakeOptions {
  readonly takeDir: string;
  readonly kind?: PerformKind | undefined;
  readonly size?: string | undefined;
  readonly theme?: string | undefined;
  readonly mode?: VideoMode | undefined;
  readonly margin?: string | undefined;
  readonly threshold?: number | undefined;
  /** Optional override shot list path. */
  readonly shotListPath?: string | undefined;
}

/** Result returned by `performVideo` and `cutPerformTake`. */
export interface PerformVideoResult {
  readonly outDir: string;
  readonly rawPath: string;
  readonly cutPath: string;
  readonly timelinePath: string;
  readonly eventsPath: string;
  readonly pagePath: string;
  readonly rawDuration: number;
  readonly cutDuration: number;
  readonly segments: readonly KeptSegment[];
  readonly waypointsCount: number;
  readonly keyCuesCount: number;
  readonly captionCuesCount: number;
  readonly check: VideoCheckResult;
  readonly warnings: readonly string[];
}

/** Verifies `gpu-screen-recorder` is installed on `PATH`. */
export const requireGpuScreenRecorder = (): string => {
  const path = Bun.which("gpu-screen-recorder");

  if (path === null) {
    throw new Error(
      "gpu-screen-recorder not found on PATH. Install it (for example: pacman -S gpu-screen-recorder) and try again.",
    );
  }

  return path;
};

/**
 * Finds a working `auto-editor` binary on `PATH` (or in mise's user install
 * folder when only an unpinned mise shim is on `PATH`), throwing with clear
 * no-root install instructions if missing.
 */
export const requireAutoEditor = (): string => {
  const onPath = Bun.which("auto-editor");

  if (onPath !== null && !onPath.includes("/mise/shims/")) return onPath;

  if (onPath !== null) {
    const check = Bun.spawnSync([onPath, "--version"], {
      stdout: "ignore",
      stderr: "ignore",
    });

    if (check.success) return onPath;
  }

  const miseBase = join(
    homedir(),
    ".local",
    "share",
    "mise",
    "installs",
    "github-wyatt-blue-auto-editor",
  );

  if (existsSync(miseBase)) {
    const versions = readdirSync(miseBase).toSorted().toReversed();

    for (const version of versions) {
      const candidate = join(miseBase, version, "auto-editor");

      if (existsSync(candidate)) return candidate;
    }
  }

  throw new Error(
    "auto-editor not found on PATH. Install its static binary with mise (no root needed):\n" +
      "  mise use --global github:WyattBlue/auto-editor@latest\n" +
      "Or download a release binary from https://github.com/WyattBlue/auto-editor/releases",
  );
};

/** Probes a video file's width, height and duration via `ffprobe`. */
export const probeVideo = (videoPath: string): VideoProbeInfo => {
  const ffprobe = Bun.which("ffprobe");

  if (ffprobe === null) {
    throw new Error(
      "ffprobe not found on PATH. Install ffmpeg (which includes ffprobe) and try again.",
    );
  }

  const proc = Bun.spawnSync(
    [
      ffprobe,
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,duration",
      "-show_entries",
      "format=duration",
      "-of",
      "json",
      videoPath,
    ],
    { stdout: "pipe", stderr: "pipe" },
  );

  if (!proc.success) {
    const err = new TextDecoder().decode(proc.stderr).trim();

    throw new Error(`ffprobe failed on ${videoPath}: ${err}`);
  }

  return parseFfprobeJson(new TextDecoder().decode(proc.stdout), videoPath);
};

const pickMonitor = (
  monitors: readonly MonitorInfo[],
  requested: string | undefined,
  region: CaptureRect | undefined,
): MonitorInfo => {
  if (requested !== undefined) {
    const found = monitors.find((m) => m.name === requested);

    if (found === undefined) {
      throw new Error(
        `Monitor "${requested}" not found. Available: ${monitors.map((m) => m.name).join(", ")}`,
      );
    }

    return found;
  }

  if (region !== undefined) {
    const cx = region.x + region.width / 2;
    const cy = region.y + region.height / 2;

    const containing = monitors.find((m) => {
      const rect = monitorLogicalRect(m);

      return (
        cx >= rect.x &&
        cx <= rect.x + rect.width &&
        cy >= rect.y &&
        cy <= rect.y + rect.height
      );
    });

    if (containing !== undefined) return containing;
  }

  const fallback = monitors.find((m) => m.focused) ?? monitors[0];

  if (fallback === undefined) {
    throw new Error("No Hyprland monitors available.");
  }

  return fallback;
};

/**
 * Waits for the performer to advance steps (Enter / Space / n) or stop (q /
 * Ctrl+C), or runs for a fixed `--duration` when non-interactive.
 */
const driveTakeSteps = async (options: {
  readonly shotList: ShotList;
  readonly promptMode: Exclude<PromptMode, "auto">;
  readonly duration: number | undefined;
  readonly elapsed: () => number;
  readonly onStep: (index: number, t: number) => void;
}): Promise<void> => {
  const total = options.shotList.steps.length;
  let current = 0;

  const announce = (index: number) => {
    const step = options.shotList.steps[index];

    if (step === undefined) return;

    options.onStep(index, options.elapsed());
    showStepPrompt(options.promptMode, {
      index,
      total,
      prompt: step.prompt,
    });
  };

  announce(0);

  // Scripted / fixed-duration mode (also used for automated synthetic verification)
  if (options.duration !== undefined && options.duration > 0) {
    const totalMs = options.duration * 1000;
    const stepIntervalMs = total > 1 ? totalMs / total : totalMs;

    await new Promise<void>((resolveWait) => {
      const timers: ReturnType<typeof setTimeout>[] = [];
      let settled = false;

      const finish = () => {
        if (settled) return;

        settled = true;

        for (const timer of timers) clearTimeout(timer);

        process.off("SIGINT", finish);
        process.off("SIGTERM", finish);
        resolveWait();
      };

      process.on("SIGINT", finish);
      process.on("SIGTERM", finish);

      for (let idx = 1; idx < total; idx += 1) {
        timers.push(setTimeout(() => announce(idx), stepIntervalMs * idx));
      }

      timers.push(setTimeout(finish, totalMs));
    });

    return;
  }

  // Interactive terminal mode
  if (process.stdin.isTTY) {
    console.log(
      "Recording... Press Enter/Space for next step, or q / Ctrl+C to stop.",
    );

    await new Promise<void>((resolveWait) => {
      let settled = false;

      const finish = () => {
        if (settled) return;

        settled = true;

        if (process.stdin.isTTY) {
          process.stdin.setRawMode(false);
        }

        process.stdin.pause();
        process.stdin.off("data", onData);
        process.off("SIGINT", finish);
        process.off("SIGTERM", finish);
        resolveWait();
      };

      const onData = (chunk: Buffer) => {
        const str = chunk.toString("utf8");

        if (str === "\u0003" || str === "q" || str === "Q") {
          finish();

          return;
        }

        if (str === "\r" || str === "\n" || str === " " || str === "n") {
          current += 1;

          if (current >= total) {
            finish();
          } else {
            announce(current);
          }
        }
      };

      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.on("data", onData);
      process.on("SIGINT", finish);
      process.on("SIGTERM", finish);
    });

    return;
  }

  // Non-TTY without --duration: wait for SIGINT or SIGTERM
  console.log("Recording... Send SIGINT or SIGTERM to stop.");

  await new Promise<void>((resolveWait) => {
    const finish = () => {
      process.off("SIGINT", finish);
      process.off("SIGTERM", finish);
      resolveWait();
    };

    process.on("SIGINT", finish);
    process.on("SIGTERM", finish);
  });
};

/**
 * Runs `auto-editor` to cut pauses/silence, remaps logged events onto the cut
 * video, scaffolds `page.html`, and runs `video check` to generate the contact
 * sheet.
 */
export const cutPerformTake = async (
  options: CutPerformTakeOptions,
): Promise<PerformVideoResult> => {
  const autoEditor = requireAutoEditor();
  const takeDir = resolve(options.takeDir);
  const rawPath = join(takeDir, "raw.mp4");
  const eventsPath = join(takeDir, "events.jsonl");
  const metaPath = join(takeDir, "take.json");

  if (!(await Bun.file(rawPath).exists())) {
    throw new Error(`Missing raw recording at ${rawPath}`);
  }

  if (!(await Bun.file(metaPath).exists())) {
    throw new Error(`Missing take metadata at ${metaPath}`);
  }

  const meta = parseTakeMetaText(await Bun.file(metaPath).text());

  const shotList =
    options.shotListPath !== undefined
      ? parseShotListText(
          await Bun.file(options.shotListPath).text(),
          options.shotListPath,
        )
      : meta.shotList;

  const events = (await Bun.file(eventsPath).exists())
    ? parseEventsJsonl(await Bun.file(eventsPath).text())
    : [];

  const kind: PerformKind = options.kind ?? meta.kind;
  const theme = options.theme ?? meta.theme;
  const mode: VideoMode = options.mode ?? meta.mode;
  const sizeStr = options.size ?? meta.size;
  const stageSize: VideoSize = parseSize(sizeStr);
  const margin = options.margin ?? "0.35s,0.35s";
  const threshold = options.threshold ?? 0.015;

  const motionRegion = computeMotionRegion(meta.monitor, meta.captureRect);
  const motionExpr = `motion:threshold=${threshold},x=${motionRegion.x},y=${motionRegion.y},w=${motionRegion.w},h=${motionRegion.h}`;

  const editExpr = meta.hasAudio
    ? `(or audio:threshold=0.04 ${motionExpr})`
    : motionExpr;

  const timelinePath = join(takeDir, "timeline.v3");
  const cutPath = join(takeDir, "cut.mp4");
  const warnings: string[] = [];

  const exportProc = Bun.spawnSync(
    [
      autoEditor,
      rawPath,
      "--edit",
      editExpr,
      "--margin",
      margin,
      "--smooth",
      "0.4s,0.2s",
      "--export",
      "v3",
      "-o",
      timelinePath,
      "--no-open",
      "--quiet",
    ],
    { stdout: "pipe", stderr: "pipe" },
  );

  let segments: readonly KeptSegment[];

  if (exportProc.success && (await Bun.file(timelinePath).exists())) {
    const timeline = parseAutoEditorTimelineText(
      await Bun.file(timelinePath).text(),
    );

    segments = parseAutoEditorTimeline(timeline);

    const renderProc = Bun.spawnSync(
      [
        autoEditor,
        timelinePath,
        "-o",
        cutPath,
        "-c:v",
        "libx264",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "--no-open",
        "--quiet",
      ],
      { stdout: "pipe", stderr: "pipe" },
    );

    if (!renderProc.success) {
      const err = new TextDecoder().decode(renderProc.stderr).trim();

      throw new Error(`auto-editor failed to render cut video: ${err}`);
    }
  } else {
    const err = new TextDecoder().decode(exportProc.stderr).trim();
    const rawInfo = probeVideo(rawPath);

    warnings.push(
      `auto-editor found no cuts (${err || "empty timeline"}); keeping full raw recording.`,
    );
    await Bun.write(cutPath, Bun.file(rawPath));
    segments = [
      {
        sourceStart: 0,
        sourceEnd: rawInfo.duration,
        cutStart: 0,
        cutEnd: rawInfo.duration,
        speed: 1,
      },
    ];
    await Bun.write(
      timelinePath,
      JSON.stringify(
        {
          version: "3",
          timebase: `${meta.fps}/1`,
          v: [
            [
              {
                src: rawPath,
                start: 0,
                dur: Math.round(rawInfo.duration * meta.fps),
                offset: 0,
                stream: 0,
              },
            ],
          ],
        },
        null,
        2,
      ),
    );
  }

  const cutInfo = probeVideo(cutPath);

  const cutDuration =
    cutInfo.duration > 0
      ? cutInfo.duration
      : (segments.at(-1)?.cutEnd ?? meta.rawDuration);

  const mapped = mapEventsToStage({
    events,
    segments,
    captureRect: meta.captureRect,
    stageSize,
    videoSize: { width: cutInfo.width, height: cutInfo.height },
    frame: kind === "release",
    frameInset: 40,
    shotList,
    cutDuration,
  });

  const pagePath = join(takeDir, "page.html");

  const html = buildPerformPageHtml({
    title: shotList.title ?? meta.title,
    kind,
    theme,
    mode,
    size: stageSize,
    duration: cutDuration,
    clipSrc: basename(cutPath),
    frameInset: 40,
    waypoints: mapped.waypoints,
    keyCues: mapped.keyCues,
    captionCues: mapped.captionCues,
    keyframes: mapped.keyframes,
  });

  await Bun.write(pagePath, html);

  const check = await checkVideoPage({
    html,
    baseDir: takeDir,
    outDir: join(takeDir, "check"),
    size: stageSize,
    theme,
    mode,
    name: shotList.title ?? meta.title,
  });

  return {
    outDir: takeDir,
    rawPath,
    cutPath,
    timelinePath,
    eventsPath,
    pagePath,
    rawDuration: meta.rawDuration,
    cutDuration,
    segments,
    waypointsCount: mapped.waypoints.length,
    keyCuesCount: mapped.keyCues.length,
    captionCuesCount: mapped.captionCues.length,
    check,
    warnings,
  };
};

/**
 * Runs the full perform mode: records one take with `gpu-screen-recorder` and
 * input logging, cuts pauses with `auto-editor`, maps events onto the cut,
 * scaffolds `page.html` and runs `video check`.
 */
export const performVideo = async (
  options: PerformVideoOptions,
): Promise<PerformVideoResult> => {
  const hypr = requireHyprland();
  const gsrPath = requireGpuScreenRecorder();

  requireAutoEditor();

  const shotList = parseShotListText(
    await Bun.file(options.shotListPath).text(),
    options.shotListPath,
  );

  const outDir = resolve(options.outDir);

  await mkdir(outDir, { recursive: true });

  const monitors = await queryMonitors(hypr);

  const parsedRegion =
    options.region !== undefined ? parseRegion(options.region) : undefined;

  const monitor = pickMonitor(monitors, options.monitor, parsedRegion);
  const captureRect: CaptureRect = parsedRegion ?? monitorLogicalRect(monitor);

  const kind: PerformKind = options.kind ?? shotList.kind ?? "technical";
  const fps = options.fps ?? shotList.fps ?? 60;
  const theme = options.theme ?? shotList.theme ?? "glazing";
  const mode: VideoMode = options.mode ?? shotList.mode ?? "dark";
  const size = options.size ?? shotList.size ?? "1920x1080";
  const keyLogMode: KeyLogMode = options.keys ?? "shortcuts";

  const promptMode = resolvePromptMode(options.prompt ?? "auto", {
    isRegion: parsedRegion !== undefined,
    monitorCount: monitors.length,
  });

  if (parsedRegion === undefined && monitors.length === 1) {
    console.warn(
      "Note: recording the whole single monitor. On-screen notifications are off so they stay out of the footage; pass --region WxH+X+Y to record a window area with desktop step prompts.",
    );
  }

  const rawPath = join(outDir, "raw.mp4");
  const eventsPath = join(outDir, "events.jsonl");

  const gsrArgs: string[] = [
    "-w",
    parsedRegion !== undefined
      ? `${parsedRegion.width}x${parsedRegion.height}+${parsedRegion.x}+${parsedRegion.y}`
      : monitor.name,
    "-f",
    String(fps),
    "-fm",
    "cfr",
    "-cursor",
    "no",
    "-c",
    "mp4",
    "-k",
    "h264",
    "-o",
    rawPath,
  ];

  if (options.audio !== undefined && options.audio !== "") {
    gsrArgs.push("-a", options.audio);
  }

  const events: PerformEvent[] = [];

  let lastPos = (await queryCursorPos(hypr)) ?? {
    x: captureRect.x + captureRect.width / 2,
    y: captureRect.y + captureRect.height / 2,
  };

  let sensitive = isSensitiveWindow(await queryActiveWindow(hypr));

  const startedAt = Date.now();

  const gsr = Bun.spawn([gsrPath, ...gsrArgs], {
    stdout: "ignore",
    stderr: "pipe",
  });

  const gsrStderrPromise = new Response(gsr.stderr).text();

  const startMs = performance.now();

  const elapsed = () =>
    Number(((performance.now() - startMs) / 1000).toFixed(3));

  events.push({ type: "pointer", t: 0, x: lastPos.x, y: lastPos.y });

  let pollInFlight = false;
  let pollCount = 0;

  const pointerTimer = setInterval(() => {
    if (pollInFlight) return;

    pollInFlight = true;
    pollCount += 1;

    const tasks: Promise<void>[] = [
      queryCursorPos(hypr).then((pos) => {
        if (pos !== undefined) {
          lastPos = pos;
          events.push({ type: "pointer", t: elapsed(), x: pos.x, y: pos.y });
        }
      }),
    ];

    if (pollCount % 8 === 0) {
      tasks.push(
        queryActiveWindow(hypr).then((win) => {
          sensitive = isSensitiveWindow(win);
        }),
      );
    }

    void Promise.all(tasks).finally(() => {
      pollInFlight = false;
    });
  }, 33);

  const evdev = startEvdevReader({
    keyLogMode,
    isSensitive: () => sensitive,
    callbacks: {
      onButton(button, pressed) {
        events.push({
          type: "click",
          t: elapsed(),
          button,
          pressed,
          x: lastPos.x,
          y: lastPos.y,
        });
      },
      onScroll(axis, delta) {
        events.push({ type: "scroll", t: elapsed(), axis, delta });
      },
      onKey(key, pressed, modifiers) {
        events.push({
          type: "key",
          t: elapsed(),
          key,
          pressed,
          modifiers: modifiers.length > 0 ? modifiers : undefined,
        });
      },
    },
  });

  if (evdev.deviceCount === 0) {
    console.warn(
      "Note: could not open any /dev/input/event* devices (check membership in the input group). Pointer positions will still be logged from Hyprland.",
    );
  }

  try {
    await driveTakeSteps({
      shotList,
      promptMode,
      duration: options.duration,
      elapsed,
      onStep(index, t) {
        const step = shotList.steps[index];

        if (step === undefined) return;

        events.push({
          type: "step",
          t,
          index,
          prompt: step.prompt,
          caption: step.caption ?? step.prompt,
          label: step.label,
        });
      },
    });
  } finally {
    clearInterval(pointerTimer);
    evdev.close();
    finishStepPrompt(promptMode, "Take finished. Cutting pauses...");

    gsr.kill("SIGINT");
  }

  const [gsrCode, gsrStderr] = await Promise.all([
    gsr.exited,
    gsrStderrPromise,
  ]);

  // A recording left by an earlier take in the same folder isn't this one's
  const raw = Bun.file(rawPath);

  if (!(await raw.exists()) || raw.lastModified < startedAt) {
    throw new Error(
      `gpu-screen-recorder exited (code ${gsrCode}) without writing ${rawPath}:\n${gsrStderr.trim()}`,
    );
  }

  const rawInfo = probeVideo(rawPath);

  await Bun.write(eventsPath, formatEventsJsonl(events));

  const meta: PerformTakeMeta = {
    title: shotList.title ?? basename(outDir),
    kind,
    theme,
    mode,
    fps,
    size,
    monitor,
    captureRect,
    rawDuration: rawInfo.duration,
    hasAudio: options.audio !== undefined && options.audio !== "",
    keyLogMode,
    shotList,
  };

  await Bun.write(join(outDir, "take.json"), JSON.stringify(meta, null, 2));

  return cutPerformTake({
    takeDir: outDir,
    kind,
    size,
    theme,
    mode,
    margin: options.margin,
    threshold: options.threshold,
  });
};
