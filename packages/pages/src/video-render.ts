/**
 * Captures frames from a Groundwork video page in headless Chromium and pipes
 * PNG buffers to `ffmpeg` to encode an H.264 MP4 (`yuv420p`, CRF 18,
 * `+faststart`, silent). Runs `checkOpenVideoSession` first and stops before
 * encoding when any check fails.
 *
 * @module
 */
import { mkdir, stat } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";

import { openVideoPage } from "./video-browser.ts";
import { checkOpenVideoSession, type VideoCheckResult } from "./video-check.ts";
import type {} from "./video-clock.ts";
import type { VideoMode, VideoSize } from "./video-sweep.ts";

/** Default file size warning budget (10 MB, GitHub's free upload limit). */
export const defaultMaxBytes = 10 * 1024 * 1024;

/** File size budget for a looping clip (5 MB), small enough to autoplay on a page. */
export const loopMaxBytes = 5 * 1024 * 1024;

/** Options for `renderVideoPage`. */
export interface RenderVideoOptions {
  readonly html: string;
  readonly baseDir?: string | undefined;
  readonly outPath: string;
  /** Directory for pre-encode key frame PNGs and contact sheet. */
  readonly framesDir?: string | undefined;
  /** Frames per second. Defaults to `60`. */
  readonly fps?: number | undefined;
  /** Stage resolution. Defaults to `1920x1080`. */
  readonly size?: VideoSize | undefined;
  readonly theme?: string | undefined;
  readonly mode?: VideoMode | undefined;
  readonly data?: unknown;
  readonly maxDuration?: number | undefined;
  /** File size warning threshold in bytes. Defaults to 10 MB, or 5 MB for a `loop` stage. */
  readonly maxBytes?: number | undefined;
  readonly executablePath?: string | undefined;
  /** Optional progress callback called during frame capture. */
  readonly onProgress?: ((frame: number, total: number) => void) | undefined;
}

/** Result of `renderVideoPage`. */
export interface RenderVideoResult {
  readonly outPath: string;
  readonly frames: number;
  readonly fps: number;
  readonly duration: number;
  readonly size: VideoSize;
  readonly bytes: number;
  readonly warnings: readonly string[];
  readonly check: VideoCheckResult;
}

/** Verifies `ffmpeg` is available on `PATH`, returning its path or throwing. */
export const requireFfmpeg = (): string => {
  const path = Bun.which("ffmpeg");

  if (path === null) {
    throw new Error(
      "ffmpeg not found on PATH. Install ffmpeg (for example: pacman -S ffmpeg, apt install ffmpeg, or brew install ffmpeg) and try again.",
    );
  }

  return path;
};

/**
 * Checks key frames, then steps `window.renderAt(t)` at `fps` and encodes an
 * H.264 MP4 via `ffmpeg`. Throws if `ffmpeg` is missing or the pre-encode
 * check reports errors.
 */
export const renderVideoPage = async (
  options: RenderVideoOptions,
): Promise<RenderVideoResult> => {
  const ffmpegPath = requireFfmpeg();
  const fps = options.fps ?? 60;

  if (!Number.isFinite(fps) || fps < 1 || fps > 120) {
    throw new Error(
      `Invalid --fps "${fps}": expected a number between 1 and 120`,
    );
  }

  const size = options.size ?? { width: 1920, height: 1080 };

  const framesDir =
    options.framesDir ??
    join(
      dirname(options.outPath),
      `${basename(options.outPath, extname(options.outPath))}-frames`,
    );

  await mkdir(dirname(options.outPath), { recursive: true });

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
    const check = await checkOpenVideoSession(session.browser, session.page, {
      outDir: framesDir,
      size,
      maxDuration: options.maxDuration,
      name: basename(options.outPath),
    });

    if (check.errors.length > 0) {
      const summary = check.errors
        .map((err) =>
          err.frame ? `[${err.frame}] ${err.message}` : err.message,
        )
        .join("\n  ");

      throw new Error(
        `Pre-encode video check failed (${check.errors.length} error${check.errors.length === 1 ? "" : "s"}). Inspect ${check.contactSheetPath}:\n  ${summary}`,
      );
    }

    const totalFrames = Math.max(1, Math.round(check.duration * fps));

    const ffmpeg = Bun.spawn(
      [
        ffmpegPath,
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-framerate",
        String(fps),
        "-i",
        "pipe:0",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        options.outPath,
      ],
      {
        stdin: "pipe",
        stdout: "ignore",
        stderr: "pipe",
      },
    );

    const stderrPromise = new Response(ffmpeg.stderr).text();

    for (let frame = 0; frame < totalFrames; frame += 1) {
      const t = frame / fps;

      await session.page.evaluate(async (time) => {
        await window.renderAt?.(time);
      }, t);

      const png = await session.page.screenshot({ type: "png" });

      await ffmpeg.stdin.write(png);
      await ffmpeg.stdin.flush();

      if (options.onProgress !== undefined) {
        options.onProgress(frame + 1, totalFrames);
      }
    }

    await ffmpeg.stdin.end();

    const [exitCode, stderrText] = await Promise.all([
      ffmpeg.exited,
      stderrPromise,
    ]);

    if (exitCode !== 0) {
      throw new Error(
        `ffmpeg exited with code ${exitCode}:\n${stderrText.trim()}`,
      );
    }

    const { size: bytes } = await stat(options.outPath);

    const maxBytes =
      options.maxBytes ?? (check.loop ? loopMaxBytes : defaultMaxBytes);

    const warnings = check.warnings.map((w) => w.message);

    if (bytes > maxBytes) {
      warnings.push(
        `Output file is ${(bytes / (1024 * 1024)).toFixed(2)} MB, over the ${(maxBytes / (1024 * 1024)).toFixed(0)} MB budget.`,
      );
    }

    return {
      outPath: options.outPath,
      frames: totalFrames,
      fps,
      duration: check.duration,
      size,
      bytes,
      warnings,
      check,
    };
  } finally {
    await session.close();
  }
};
