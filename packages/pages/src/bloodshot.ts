/**
 * The one Bloodshot release Groundwork renders with, pinned here, and what has
 * to be on the machine for it. Nothing is downloaded: what's missing is said,
 * with how to get it.
 *
 * @module
 */
import { join } from "node:path";

import { run } from "./demo-run.ts";

export const bloodshotVersion = "0.1.2";

const getBloodshot = `Get it with "mise use github:anomalyco/bloodshot@${bloodshotVersion}", or from https://github.com/anomalyco/bloodshot/releases/tag/v${bloodshotVersion}`;

export const findBloodshot = async (): Promise<string> => {
  for (const program of ["ffmpeg", "ffprobe"]) {
    if (Bun.which(program) === null) {
      throw new Error(
        `${program} isn't installed. Get it with your system's package manager, where it's called ffmpeg`,
      );
    }
  }

  const path = Bun.which("bloodshot");

  if (path === null) {
    throw new Error(
      `bloodshot ${bloodshotVersion} isn't installed. ${getBloodshot}`,
    );
  }

  const said = (await run([path, "--version"])).stdout.toString().trim();

  if (said !== `bloodshot ${bloodshotVersion}`) {
    throw new Error(
      `${path} is "${said}"; Groundwork renders with ${bloodshotVersion}. ${getBloodshot}`,
    );
  }

  return path;
};

/** Renders one tiny picture, the only sure sign that the graphics card works. */
export const tryBloodshot = async (bloodshot: string, dir: string) => {
  const project = join(dir, "try.json");

  await Bun.write(
    project,
    JSON.stringify({
      version: 1,
      size: [64, 64],
      rate: "30",
      media: { dot: { type: "solid", color: "#000000" } },
      clips: [{ id: "dot", src: "dot", track: 0, at: 0, in: 0, duration: 1 }],
    }),
  );

  const tried = await run([
    bloodshot,
    "project",
    "render",
    project,
    "-o",
    join(dir, "try.mp4"),
    "--replace",
  ]);

  if (tried.code !== 0) {
    throw new Error(
      `bloodshot couldn't render, which needs Vulkan: install your graphics card's Vulkan driver (such as vulkan-radeon, vulkan-intel or nvidia-utils), or vulkan-swrast to render on the processor. It said:\n${`${tried.stderr}${tried.stdout.toString()}`.trim().slice(-1_000)}`,
    );
  }
};
