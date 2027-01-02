/**
 * Hyprland integration for `groundwork-pages video perform`: monitor geometry,
 * fast pointer polling over the Hyprland Unix socket, active-window checks for
 * password-manager privacy, and quiet step prompts. Linux/Hyprland-first;
 * fails clearly on other platforms or compositors.
 *
 * @module
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import type { CaptureRect } from "./take.ts";
import {
  parseActiveWindowJson,
  parseHyprMonitorsJson,
  type ActiveWindowInfo,
  type MonitorInfo,
  type PromptMode,
} from "./video-perform-types.ts";

/** Resolved Hyprland CLI and Unix socket paths. */
export interface HyprlandEnv {
  readonly hyprctlPath: string;
  readonly socketPath: string | undefined;
}

/** Ensures we are running on Linux under Hyprland, returning the socket path if present. */
export const requireHyprland = (): HyprlandEnv => {
  if (process.platform !== "linux") {
    throw new Error(
      `video perform is Linux/Hyprland-only (current platform: ${process.platform}). Record the clip yourself and make it a "recording" demo with "groundwork-pages demo" instead.`,
    );
  }

  const hyprctlPath = Bun.which("hyprctl");
  const sig = process.env.HYPRLAND_INSTANCE_SIGNATURE;
  const runtimeDir = process.env.XDG_RUNTIME_DIR;

  if (hyprctlPath === null || !sig) {
    throw new Error(
      "video perform requires a running Hyprland session (hyprctl on PATH and HYPRLAND_INSTANCE_SIGNATURE set).",
    );
  }

  const candidate = runtimeDir
    ? join(runtimeDir, "hypr", sig, ".socket.sock")
    : undefined;

  const socketPath =
    candidate !== undefined && existsSync(candidate) ? candidate : undefined;

  return { hyprctlPath, socketPath } satisfies HyprlandEnv;
};

/** Sends a single command to the Hyprland Unix socket and reads its reply. */
const queryHyprSocket = async (
  socketPath: string,
  command: string,
): Promise<string> =>
  new Promise((resolve, reject) => {
    let output = "";

    Bun.connect({
      unix: socketPath,
      socket: {
        open(socket) {
          socket.write(command);
        },
        data(_socket, chunk) {
          output += Buffer.from(chunk).toString("utf8");
        },
        close() {
          resolve(output.trim());
        },
        error(_socket, err) {
          reject(err);
        },
      },
    }).catch(reject);
  });

const runHyprctl = (hyprctlPath: string, args: readonly string[]): string => {
  const proc = Bun.spawnSync([hyprctlPath, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });

  if (!proc.success) {
    const err = new TextDecoder().decode(proc.stderr).trim();

    throw new Error(`hyprctl ${args.join(" ")} failed: ${err}`);
  }

  return new TextDecoder().decode(proc.stdout).trim();
};

/** Queries Hyprland monitors with offset, physical size and scale. */
export const queryMonitors = async (
  env: HyprlandEnv,
): Promise<readonly MonitorInfo[]> => {
  const raw =
    env.socketPath !== undefined
      ? await queryHyprSocket(env.socketPath, "j/monitors")
      : runHyprctl(env.hyprctlPath, ["monitors", "-j"]);

  const monitors = parseHyprMonitorsJson(raw);

  if (monitors.length === 0) {
    throw new Error("No Hyprland monitors found.");
  }

  return monitors;
};

/** Returns the logical desktop rectangle of a Hyprland monitor. */
export const monitorLogicalRect = (monitor: MonitorInfo): CaptureRect => {
  const swapped = monitor.transform % 2 === 1;
  const width = (swapped ? monitor.height : monitor.width) / monitor.scale;
  const height = (swapped ? monitor.width : monitor.height) / monitor.scale;

  return {
    x: monitor.x,
    y: monitor.y,
    width,
    height,
  };
};

/** Parses a `WxH+X+Y` region string into a logical `CaptureRect`. */
export const parseRegion = (raw: string): CaptureRect => {
  const match = /^(\d+)x(\d+)\+(-?\d+)\+(-?\d+)$/i.exec(raw.trim());

  if (match === null) {
    throw new Error(
      `Invalid --region "${raw}": expected WxH+X+Y (for example 1280x720+80+60)`,
    );
  }

  const width = Number.parseInt(match[1] ?? "", 10);
  const height = Number.parseInt(match[2] ?? "", 10);
  const x = Number.parseInt(match[3] ?? "", 10);
  const y = Number.parseInt(match[4] ?? "", 10);

  if (width < 64 || height < 64) {
    throw new Error(
      `Invalid --region "${raw}": width and height must be at least 64`,
    );
  }

  return { x, y, width, height };
};

/** Queries the current cursor position in logical Hyprland coordinates. */
export const queryCursorPos = async (
  env: HyprlandEnv,
): Promise<{ readonly x: number; readonly y: number } | undefined> => {
  try {
    const raw =
      env.socketPath !== undefined
        ? await queryHyprSocket(env.socketPath, "cursorpos")
        : runHyprctl(env.hyprctlPath, ["cursorpos"]);

    const parts = raw.split(",");

    if (parts.length !== 2) return undefined;

    const x = Number.parseFloat(parts[0]?.trim() ?? "");
    const y = Number.parseFloat(parts[1]?.trim() ?? "");

    if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;

    return { x, y };
  } catch {
    return undefined;
  }
};

/**
 * Queries the focused Hyprland window's class and title for privacy checks,
 * or `undefined` when Hyprland doesn't answer, so the caller can log nothing
 * until it knows.
 */
export const queryActiveWindow = async (
  env: HyprlandEnv,
): Promise<ActiveWindowInfo | undefined> => {
  try {
    const raw =
      env.socketPath !== undefined
        ? await queryHyprSocket(env.socketPath, "j/activewindow")
        : runHyprctl(env.hyprctlPath, ["activewindow", "-j"]);

    return parseActiveWindowJson(raw);
  } catch {
    return undefined;
  }
};

const notifyReplaceId = "49201";

/**
 * Resolves `PromptMode`: in `auto` mode, uses `notify` when recording a region
 * or when more than one monitor is attached (so notifications stay off the
 * captured frame), and `terminal` when capturing a single full monitor.
 */
export const resolvePromptMode = (
  mode: PromptMode,
  options: { readonly isRegion: boolean; readonly monitorCount: number },
): Exclude<PromptMode, "auto"> => {
  if (mode !== "auto") return mode;

  if (
    (options.isRegion || options.monitorCount > 1) &&
    Bun.which("notify-send") !== null
  ) {
    return "notify";
  }

  return "terminal";
};

/** Displays the current shot-list step quietly to the performer. */
export const showStepPrompt = (
  mode: Exclude<PromptMode, "auto">,
  step: {
    readonly index: number;
    readonly total: number;
    readonly prompt: string;
  },
): void => {
  const heading = `Step ${step.index + 1}/${step.total}`;

  if (mode === "none") return;

  if (mode === "notify") {
    const notifyPath = Bun.which("notify-send");

    if (notifyPath !== null) {
      Bun.spawn(
        [
          notifyPath,
          "-a",
          "groundwork-pages",
          "-r",
          notifyReplaceId,
          "-t",
          "0",
          "-u",
          "low",
          heading,
          step.prompt,
        ],
        { stdout: "ignore", stderr: "ignore" },
      );
    }
  }

  console.log(`\n[${heading}] ${step.prompt}`);
};

/** Updates or clears the on-screen notification once recording stops. */
export const finishStepPrompt = (
  mode: Exclude<PromptMode, "auto">,
  message: string,
): void => {
  if (mode !== "notify") return;

  const notifyPath = Bun.which("notify-send");

  if (notifyPath === null) return;

  Bun.spawn(
    [
      notifyPath,
      "-a",
      "groundwork-pages",
      "-r",
      notifyReplaceId,
      "-t",
      "2000",
      "-u",
      "low",
      "groundwork-pages",
      message,
    ],
    { stdout: "ignore", stderr: "ignore" },
  );
};
