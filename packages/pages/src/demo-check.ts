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
import type { Take } from "./demo-record.ts";
import { must, run } from "./demo-run.ts";

/** The smallest text, in the finished picture's pixels. */
export const leastText = 18;

/** The smallest of the page's own text in the footage. */
export const leastPageText = 12;

const longest = 120;
export const mostBytes = 10_000_000;

/** A clip or card's id, as the demo file's author knows it. */
const named = (id: string) => {
  const [kind, name] = id.split(".");
  const step = `step "${name}"`;

  switch (kind) {
    case "caption":
      return name === undefined ? id : `${step}: its caption`;
    case "key":
      return `${step}: a key cap`;
    case "highlight":
      return name === undefined ? id : `${step}: its highlight`;
    case "press":
      return name === undefined ? "the press ring" : `${step}: a press ring`;
    case "label":
      return name === undefined ? id : `view "${name}": its label`;
    case "title":
      return "the title card (title, tagline and note)";
    case "end":
      return "the end card (title and end)";
    default:
      return id;
  }
};

export const checkTakes = (takes: readonly Take[]): string[] =>
  takes.flatMap((take) =>
    take.steps.flatMap(({ id, smallest }) =>
      smallest === undefined || smallest.size >= leastPageText
        ? []
        : [
            `step "${id}": "${smallest.text}" on the page is ${smallest.size.toFixed(1)}px in the finished picture, under ${leastPageText}px; make the view's viewport smaller, or enlarge it with the view's css`,
          ],
    ),
  );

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
      problems.push(`${named(card.id)}: "${text}" doesn't fit`);
    }
  }

  for (const clip of clips) {
    const [left, top, right, bottom] = reach(clip);

    if (left < 0 || top < 0 || right > stage.width || bottom > stage.height) {
      problems.push(
        `${named(clip.id)}: leaves the picture (${left},${top} to ${right},${bottom})`,
      );
    }
  }

  for (const [id, size] of built.textSizes) {
    if (size < leastText) {
      problems.push(`${named(id)}: ${size}px text, under ${leastText}px`);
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
        problems.push(
          `${named(one.id)} and ${named(other.id)} are on top of each other`,
        );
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

  const { stdout: bytes } = await must(`Reading ${video}`, [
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
  ]);

  if (bytes.length === 0) throw new Error(`ffmpeg couldn't read ${video}`);

  const size = small.width * small.height;
  const blank: number[] = [];

  for (let from = 0; from + size <= bytes.length; from += size) {
    let low = 255;
    let high = 0;

    for (const value of bytes.subarray(from, from + size)) {
      low = Math.min(low, value);
      high = Math.max(high, value);
    }

    if (high - low < leastRange) blank.push(from / size);
  }

  // Fading out and back in leaves two blank frames where one part meets the
  // next, which only one look can land on, so a blank is two looks in a row.
  return blank.flatMap((look) =>
    blank.includes(look - 1) || blank.includes(look + 1) ? [look / 10] : [],
  );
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
  const qa = await run([bloodshot, "qa", "--video", video]);

  if (qa.code !== 0) {
    problems.push(
      `flashing or unreadable, says bloodshot qa:\n${qa.stdout.toString()}`,
    );
  }

  return { problems, warnings: [] };
};
