/**
 * What `video check` caught that Bloodshot doesn't: on the project before a
 * render (things off the picture, text cut or too small, words and marks on
 * top of each other, length), and on the finished clip (blank pictures, file
 * size, flashing).
 *
 * @module
 */
import type { Card } from "./demo-cards.ts";
import { rate, stage, type Built, type Clip } from "./demo-project.ts";

/** The smallest text, in the finished picture's pixels. */
export const leastText = 18;
const longest = 120;
export const mostBytes = 10_000_000;

export interface Report {
  readonly problems: readonly string[];
  readonly warnings: readonly string[];
}

/** Every place a clip gets to, as `[left, top, right, bottom]`. */
const reach = (clip: Clip) => {
  const [x, y, width, height] = clip.rect ?? [0, 0, stage.width, stage.height];

  const along = (keys: readonly { value: number }[] | undefined) =>
    keys === undefined || keys.length === 0 ? [0] : keys.map((k) => k.value);

  const dx = along(clip.transform?.tx);
  const dy = along(clip.transform?.ty);

  return [
    x + Math.min(...dx),
    y + Math.min(...dy),
    x + width + Math.max(...dx),
    y + height + Math.max(...dy),
  ] as const;
};

export const checkProject = (built: Built, cards: Iterable<Card>): Report => {
  const problems: string[] = [];
  const warnings: string[] = [];
  const { clips } = built.project;

  for (const card of cards) {
    for (const text of card.cut) {
      problems.push(`${card.id}: "${text}" doesn't fit`);
    }
  }

  for (const clip of clips) {
    const [left, top, right, bottom] = reach(clip);

    if (left < 0 || top < 0 || right > stage.width || bottom > stage.height) {
      problems.push(
        `${clip.id}: leaves the picture (${left},${top} to ${right},${bottom})`,
      );
    }
  }

  for (const [id, size] of built.textSizes) {
    if (size < leastText) {
      problems.push(`${id}: ${size}px text, under ${leastText}px`);
    }
  }

  const marks = clips.filter((clip) =>
    ["caption", "keys", "highlight"].includes(built.roles.get(clip.id) ?? ""),
  );

  for (const [index, one] of marks.entries()) {
    for (const other of marks.slice(index + 1)) {
      const together =
        one.at < other.at + other.duration && other.at < one.at + one.duration;

      if (!together) continue;

      const a = reach(one);
      const b = reach(other);

      if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) {
        problems.push(`${one.id} and ${other.id} are on top of each other`);
      }
    }
  }

  const length = Math.max(...clips.map((c) => c.at + c.duration)) / rate;

  if (length > longest) {
    warnings.push(`${length.toFixed(0)} s is over ${longest} s`);
  }

  return { problems, warnings };
};

/** How far apart a small gray copy's darkest and lightest pixels must be. */
const leastRange = 12;

const blankAt = async (video: string) => {
  const small = { width: 192, height: 108 };

  const ffmpeg = Bun.spawn(
    [
      "ffmpeg",
      "-v",
      "error",
      "-i",
      video,
      "-vf",
      `fps=10,scale=${small.width}:${small.height},format=gray`,
      "-f",
      "rawvideo",
      "-",
    ],
    { stderr: "inherit" },
  );

  const bytes = new Uint8Array(await new Response(ffmpeg.stdout).arrayBuffer());

  if ((await ffmpeg.exited) !== 0 || bytes.length === 0) {
    throw new Error(`ffmpeg couldn't read ${video}`);
  }

  const size = small.width * small.height;
  const blank: number[] = [];

  for (let from = 0; from + size <= bytes.length; from += size) {
    let low = 255;
    let high = 0;

    for (const value of bytes.subarray(from, from + size)) {
      low = Math.min(low, value);
      high = Math.max(high, value);
    }

    if (high - low < leastRange) blank.push(from / size / 10);
  }

  return blank;
};

export const checkClip = async (
  bloodshot: string,
  video: string,
): Promise<Report> => {
  const problems: string[] = [];
  const blank = await blankAt(video);

  const [firstBlank] = blank;

  if (firstBlank !== undefined) {
    problems.push(
      `blank picture at ${firstBlank.toFixed(1)} s (${blank.length} of the tenths looked at)`,
    );
  }

  const bytes = Bun.file(video).size;

  if (bytes > mostBytes) {
    problems.push(
      `${(bytes / 1e6).toFixed(1)} MB is over ${mostBytes / 1e6} MB`,
    );
  }

  // Without --strict-health or --check-audio, which refuse ordinary
  // interface clips: this is the flash limit.
  const qa = Bun.spawn([bloodshot, "qa", "--video", video], {
    stdout: "pipe",
    stderr: "pipe",
  });

  const said = await new Response(qa.stdout).text();

  if ((await qa.exited) !== 0) {
    problems.push(`flashing or unreadable, says bloodshot qa:\n${said}`);
  }

  return { problems, warnings: [] };
};
