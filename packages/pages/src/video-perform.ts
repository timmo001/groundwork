/**
 * `groundwork-pages video perform`: guides the performer through a 3 to 5 step
 * shot list while recording one steady-frame-rate take with
 * `gpu-screen-recorder` (cursor hidden) and logging pointer, click, scroll and
 * privacy-filtered key events. A `recording` demo makes the video from the take.
 *
 * @module
 */
import { mkdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

import {
  formatEventsJsonl,
  type CaptureRect,
  type KeyLogMode,
  type PerformEvent,
  type PerformTakeMeta,
  type StepEvent,
} from "./take.ts";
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
  parseShotListText,
  type MonitorInfo,
  type PromptMode,
  type ShotList,
} from "./video-perform-types.ts";

/** Options for `performVideo`. */
export interface PerformVideoOptions {
  readonly shotListPath: string;
  readonly outDir: string;
  readonly monitor?: string | undefined;
  readonly region?: string | undefined;
  readonly fps?: number | undefined;
  readonly audio?: string | undefined;
  readonly keys?: KeyLogMode | undefined;
  readonly prompt?: PromptMode | undefined;
  /** Optional fixed recording duration in seconds (for scripted or synthetic takes). */
  readonly duration?: number | undefined;
}

/** The take `performVideo` wrote. */
export interface PerformVideoResult {
  readonly outDir: string;
  readonly rawPath: string;
  readonly eventsPath: string;
  readonly takePath: string;
  /** Seconds from the start of the recording to the stop. */
  readonly duration: number;
  /** The steps the performer got to. */
  readonly steps: readonly StepEvent[];
}

/** What to do next with a take: the `recording` demo that makes it a video. */
export const demoSteps = (
  takeDir: string,
  steps: readonly StepEvent[],
  from: string = process.cwd(),
): string =>
  [
    "To make a demo of this take, run from the repository's root:",
    "  groundwork-pages demo new <name> recording",
    `In docs/demos/<name>.demo.yml, replace "recording:" and "steps:" with:`,
    "",
    "recording:",
    `  take: ${JSON.stringify(relative(from, takeDir) || ".")}`,
    "steps:",
    ...steps.flatMap((step, index) => [
      `  - id: step-${index + 1}`,
      `    caption: ${JSON.stringify(step.caption.replaceAll(/\s+/g, " "))}`,
    ]),
    "",
    "Then: groundwork-pages demo docs/demos/<name>.demo.yml",
  ].join("\n");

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
 * Records one take with `gpu-screen-recorder` and input logging, and writes
 * `raw.mp4`, `events.jsonl` and `take.json` to `outDir`.
 */
export const performVideo = async (
  options: PerformVideoOptions,
): Promise<PerformVideoResult> => {
  const hypr = requireHyprland();
  const gsrPath = requireGpuScreenRecorder();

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

  const fps = options.fps ?? shotList.fps ?? 60;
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
  const takePath = join(outDir, "take.json");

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
  const steps: StepEvent[] = [];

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

  let duration = 0;

  try {
    await driveTakeSteps({
      shotList,
      promptMode,
      duration: options.duration,
      elapsed,
      onStep(index, t) {
        const step = shotList.steps[index];

        if (step === undefined) return;

        const event: StepEvent = {
          type: "step",
          t,
          index,
          prompt: step.prompt,
          caption: step.caption ?? step.prompt,
          label: step.label,
        };

        events.push(event);
        steps.push(event);
      },
    });
  } finally {
    duration = elapsed();
    clearInterval(pointerTimer);
    evdev.close();
    finishStepPrompt(promptMode, "Take finished.");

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

  await Bun.write(eventsPath, formatEventsJsonl(events));

  const meta: PerformTakeMeta = { captureRect, keyLogMode };

  await Bun.write(takePath, JSON.stringify(meta, null, 2));

  return { outDir, rawPath, eventsPath, takePath, duration, steps };
};
