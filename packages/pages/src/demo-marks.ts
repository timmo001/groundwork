/**
 * A recording's `marks.json`: read, checked against the demo's steps and the
 * clip, and moved onto the clip as it will be, with its cuts out and its holds
 * in. A `video perform` take is read as marks too.
 *
 * @module
 */
import { Schema } from "effect";

import { remapStepTime, remapTime, type KeptSegment } from "./clip-time.ts";
import { decoder, stepName, type RecordingStep } from "./demo-file.ts";
import { DemoMarks, DemoStepMark } from "./demo-manifest.ts";
import type { StepMark, Take } from "./demo-record.ts";
import type {
  parseEventsJsonl,
  parseTakeMetaText,
} from "./video-perform-types.ts";

export const rate = 30;

/** The least a step is on screen, so its caption can be read at all. */
const leastStep = rate / 2;

const marksOf = decoder(DemoMarks);
const stepMarkOf = decoder(DemoStepMark);

const listed = Schema.is(Schema.Struct({ steps: Schema.Array(Schema.Json) }));
const decodeJson = Schema.decodeUnknownSync(Schema.Json);

const json = (text: string) => {
  try {
    return decodeJson(JSON.parse(text));
  } catch (error) {
    throw new Error(`marks.json: it isn't JSON: ${String(error)}`, {
      cause: error,
    });
  }
};

export const parseMarks = (text: string): DemoMarks => {
  const raw = json(text);

  // A step at a time first, so a wrong one is named rather than numbered.
  if (listed(raw)) {
    for (const [index, step] of raw.steps.entries()) {
      stepMarkOf(step, `marks.json: ${stepName(step, index)}`);
    }
  }

  return marksOf(raw, "marks.json");
};

/** A stretch of the footage that's kept, then rested on for `hold` frames. */
interface Piece {
  readonly from: number;
  readonly to: number;
  readonly hold: number;
}

export interface Plan {
  readonly pieces: readonly Piece[];
  /** How many frames the finished footage has. */
  readonly frames: number;
  readonly steps: readonly StepMark[];
  readonly pointer: Take["pointer"];
}

const seconds = (value: number) => `${Math.round(value * 100) / 100} s`;

/** The marks' steps against the demo's: each once, in order, with no overlap. */
const matched = (
  steps: readonly RecordingStep[],
  marks: DemoMarks["steps"],
  duration: number,
) => {
  const ids = steps.map((step) => step.id);

  for (const { id } of marks) {
    if (!ids.includes(id)) {
      throw new Error(
        `marks.json: step "${id}": the demo file has no step with this id`,
      );
    }

    if (marks.filter((each) => each.id === id).length > 1) {
      throw new Error(`marks.json: step "${id}": it's marked twice`);
    }
  }

  for (const id of ids) {
    if (!marks.some((mark) => mark.id === id)) {
      throw new Error(`marks.json: step "${id}": it has no mark`);
    }
  }

  return marks.map((mark, index) => {
    const where = `marks.json: step "${mark.id}"`;
    const before = marks[index - 1];

    if (mark.id !== ids[index]) {
      throw new Error(
        `${where}: it's out of order; the demo file has step "${ids[index]}" here`,
      );
    }

    if (mark.end <= mark.start) {
      throw new Error(
        `${where}: its end, ${seconds(mark.end)}, isn't after its start, ${seconds(mark.start)}`,
      );
    }

    if (before !== undefined && mark.start < before.end) {
      throw new Error(
        `${where}: it starts at ${seconds(mark.start)}, before step "${before.id}" ends at ${seconds(before.end)}`,
      );
    }

    // A script's clock can run a frame past the last picture.
    if (mark.end > duration + 1 / rate) {
      throw new Error(
        `${where}: it ends at ${seconds(mark.end)}, after the clip does at ${seconds(duration)}`,
      );
    }

    return mark;
  });
};

/** The frames left once the cuts are taken out, as stretches in order. */
const kept = (cuts: NonNullable<DemoMarks["cuts"]>, frames: number) => {
  const left: { from: number; to: number }[] = [];
  let from = 0;

  for (const [index, cut] of cuts.entries()) {
    if (cut.end <= cut.start) {
      throw new Error(
        `marks.json: cuts ${index + 1}: its end isn't after its start`,
      );
    }
  }

  for (const cut of cuts.toSorted((a, b) => a.start - b.start)) {
    const to = Math.min(frames, Math.round(cut.start * rate));

    if (to > from) left.push({ from, to });
    from = Math.max(from, Math.round(cut.end * rate));
  }

  if (frames > from) left.push({ from, to: frames });

  return left;
};

/**
 * Checks the marks against the demo's steps and the clip, and moves every time
 * onto the clip as it will be, with its cuts out and its holds in.
 */
export const planRecording = (
  steps: readonly RecordingStep[],
  marks: DemoMarks,
  clip: {
    readonly frames: number;
    readonly width: number;
    readonly height: number;
    /** What the footage is scaled by, never more than 1. */
    readonly scale: number;
  },
): Plan => {
  const duration = clip.frames / rate;
  const found = matched(steps, marks.steps, duration);
  const left = kept(marks.cuts ?? [], clip.frames);

  const frame = (time: number) =>
    Math.min(clip.frames, Math.round(time * rate));

  const rests = found.map((mark, index) => {
    const from = frame(mark.start);
    const to = frame(mark.end);

    // The last kept frame of the step, which its hold rests on.
    const last = left.findLast((piece) => piece.from < to && piece.to > from);

    if (last === undefined) {
      throw new Error(
        `marks.json: step "${mark.id}": all of it is inside a cut`,
      );
    }

    return {
      at: Math.min(last.to, to),
      hold: Math.round((steps[index]?.hold ?? 0) * rate),
    };
  });

  const pieces: Piece[] = [];

  for (const { from, to } of left) {
    let start = from;

    for (const rest of rests) {
      if (rest.hold === 0 || rest.at <= start || rest.at > to) continue;

      pieces.push({ from: start, to: rest.at, hold: rest.hold });
      start = rest.at;
    }

    if (to > start) pieces.push({ from: start, to, hold: 0 });
  }

  const segments: KeptSegment[] = [];
  let frames = 0;

  for (const { from, to, hold } of pieces) {
    segments.push({
      sourceStart: from / rate,
      sourceEnd: to / rate,
      cutStart: frames / rate,
      cutEnd: (frames + to - from) / rate,
      speed: 1,
    });
    frames += to - from + hold;
  }

  // A start at a boundary belongs after it, past any hold.
  const opens = (time: number) =>
    Math.round(
      (remapStepTime(frame(time) / rate + 1e-6, segments) ?? 0) * rate,
    ) / rate;

  const starts = found.map((mark) => opens(mark.start));

  /** The first step's caption is up from the clip's start. */
  const shown = (index: number) =>
    index === 0 ? 0 : (starts[index] ?? frames / rate);

  for (const [index, mark] of found.entries()) {
    const on = shown(index + 1) - shown(index);

    if (Math.round(on * rate) < leastStep) {
      throw new Error(
        `marks.json: step "${mark.id}": it's on screen for ${seconds(on)}; a step needs at least ${seconds(leastStep / rate)} for its caption`,
      );
    }
  }

  /** An event's time on the finished clip; undefined when it was cut. */
  const moved = (time: number, what: string) => {
    if (time > duration + 1 / rate) {
      throw new Error(
        `marks.json: ${what}: ${seconds(time)} is after the clip ends, at ${seconds(duration)}`,
      );
    }

    return remapTime(Math.min(time, duration), segments);
  };

  const placed = (x: number, y: number, what: string) => {
    if (x < 0 || y < 0 || x > clip.width || y > clip.height) {
      throw new Error(
        `marks.json: ${what}: (${x}, ${y}) is outside the clip's ${clip.width}x${clip.height}`,
      );
    }

    return { x: x * clip.scale, y: y * clip.scale };
  };

  /** The step on screen at a time on the finished clip. */
  const during = (time: number) =>
    Math.max(
      0,
      starts.findLastIndex((start) => start <= time + 1e-6),
    );

  const events = <T extends { readonly t: number }, R extends { t: number }>(
    list: readonly T[],
    name: string,
    to: (event: T, t: number, what: string) => R,
  ): R[] =>
    list
      .flatMap((event, index) => {
        const what = `${name} ${index + 1}`;
        const t = moved(event.t, what);

        return t === undefined ? [] : [to(event, t, what)];
      })
      .toSorted((a, b) => a.t - b.t);

  const keys = events(marks.keys ?? [], "keys", ({ key }, t) => ({ t, key }));

  const presses = events(marks.clicks ?? [], "clicks", ({ x, y }, t, what) => ({
    t,
    ...placed(x, y, what),
  }));

  const pointer = events(
    marks.pointer ?? [],
    "pointer",
    ({ x, y, down }, t, what) => ({
      t,
      ...placed(x, y, what),
      down: down ?? false,
    }),
  );

  return {
    pieces,
    frames,
    pointer,
    steps: found.map((mark, index) => ({
      id: mark.id,
      start: starts[index] ?? 0,
      // Its last kept frame, and the rest on it.
      end:
        (remapStepTime((rests[index]?.at ?? 0) / rate, segments) ?? 0) +
        (rests[index]?.hold ?? 0) / rate,
      presses: presses.filter((press) => during(press.t) === index),
      keys: keys.filter((press) => during(press.t) === index),
    })),
  };
};

/**
 * A `video perform` take as marks: each step lasts from when it was announced
 * to the next, and the pointer, clicks and keys it logged carry over.
 */
export const performMarks = (
  steps: readonly RecordingStep[],
  events: ReturnType<typeof parseEventsJsonl>,
  captureRect: ReturnType<typeof parseTakeMetaText>["captureRect"],
  clip: {
    readonly duration: number;
    readonly width: number;
    readonly height: number;
  },
): DemoMarks => {
  const ordered = events
    .filter((event) => event.t >= 0 && event.t <= clip.duration)
    .toSorted((a, b) => a.t - b.t);

  const announced = ordered.filter((event) => event.type === "step");

  if (announced.length !== steps.length) {
    const missing = steps[announced.length];

    throw new Error(
      `events.jsonl: ${missing === undefined ? `it has ${announced.length} steps and the demo file ${steps.length}` : `step "${missing.id}": the take never got to it`}`,
    );
  }

  const inClip = (x: number, y: number) => {
    const across = (x - captureRect.x) / captureRect.width;
    const down = (y - captureRect.y) / captureRect.height;

    return across < 0 || across > 1 || down < 0 || down > 1
      ? undefined
      : { x: across * clip.width, y: down * clip.height };
  };

  let held = false;
  const pointer: NonNullable<DemoMarks["pointer"]>[number][] = [];
  const clicks: NonNullable<DemoMarks["clicks"]>[number][] = [];
  const keys: NonNullable<DemoMarks["keys"]>[number][] = [];

  for (const event of ordered) {
    if (event.type === "key" && event.pressed) {
      keys.push({
        t: event.t,
        key: [...(event.modifiers ?? []), event.key].join("+"),
      });
    }

    if (event.type !== "pointer" && event.type !== "click") continue;

    if (event.type === "click") held = event.pressed;

    const at = inClip(event.x, event.y);

    if (at === undefined) continue;

    pointer.push({ t: event.t, ...at, down: held });

    if (event.type === "click" && event.pressed) {
      clicks.push({ t: event.t, ...at });
    }
  }

  return {
    version: 1,
    steps: announced.map((event, index) => ({
      id: steps[index]?.id ?? "",
      start: event.t,
      end: announced[index + 1]?.t ?? clip.duration,
    })),
    keys,
    pointer,
    clicks,
  };
};
