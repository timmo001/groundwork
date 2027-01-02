/**
 * Lays the recordings and the drawn cards out as one Bloodshot project: the
 * title, each recording in a flat panel with its caption below, the pointer,
 * key caps and highlight at the times the recorder noted, and the end card.
 *
 * @module
 */
import type { Card } from "./demo-cards.ts";
import type { Demo } from "./demo-file.ts";
import type { Cue } from "./demo-outputs.ts";
import type { Box, Point, Take } from "./demo-record.ts";

export const stage = { width: 1920, height: 1080 };
export const rate = 30;

/** The footage and its panel sit above this; captions sit below it. */
const band = 920;
const pad = 20;

const seconds = (value: number) => Math.round(value * rate);

const even = (value: number) => Math.round(value / 2) * 2;

export interface Key {
  readonly at: number;
  readonly value: number;
  readonly ease?: "linear" | "bezier" | "hold";
  readonly bezier?: readonly [number, number, number, number];
}

export interface Clip {
  readonly id: string;
  readonly src: string;
  readonly track: number;
  readonly at: number;
  readonly in: number;
  readonly duration: number;
  readonly rect?: readonly [number, number, number, number];
  readonly fade_in?: number;
  readonly fade_out?: number;
  readonly gain_db?: number;
  readonly transform?: {
    readonly tx?: readonly Key[];
    readonly ty?: readonly Key[];
    readonly scale_x?: readonly Key[];
    readonly scale_y?: readonly Key[];
    readonly opacity?: readonly Key[];
  };
  readonly effects?: readonly Frame[];
}

/** A rounded corner and border round a clip. */
export interface Frame {
  readonly type: "frame";
  readonly radius: number;
  readonly border_width: number;
  /** Red, green, blue and alpha, each from 0 to 1. */
  readonly border: readonly number[];
}

export interface Solid {
  readonly type: "solid";
  readonly color: string;
  readonly radius?: number;
}

/** A clip's source: a file's path, or a flat shape. */
export type Source = string | Solid;

export interface Project {
  readonly version: 1;
  readonly size: readonly [number, number];
  readonly rate: string;
  readonly media: Record<string, Source>;
  readonly clips: readonly Clip[];
  readonly markers: Record<string, number>;
}

/** What each clip is, for the checks that Bloodshot doesn't make. */
export type Role = "caption" | "keys" | "highlight" | "pointer" | "other";

export interface Built {
  readonly project: Project;
  readonly roles: ReadonlyMap<string, Role>;
  /** Text sizes on the finished picture, per clip. */
  readonly textSizes: ReadonlyMap<string, number>;
  /** When each caption is on screen, in seconds. */
  readonly captions: readonly Cue[];
  /** Per step, the time just before it starts to fade, for the poster. */
  readonly ends: ReadonlyMap<string, number>;
}

/** The path the pointer took, one key per picture it moved in. */
const path = (points: readonly Point[], frames: number) => {
  const tx: Key[] = [];
  const ty: Key[] = [];
  const [first, ...rest] = points;

  if (first === undefined) return { tx, ty };

  let from = first;
  let next = 0;

  for (let frame = 0; frame < frames; frame++) {
    const t = frame / rate;

    for (
      let point = rest[next];
      point !== undefined && point.t <= t;
      point = rest[++next]
    ) {
      from = point;
    }

    const to = rest[next] ?? from;

    const p =
      to.t === from.t
        ? 0
        : Math.max(0, Math.min(1, (t - from.t) / (to.t - from.t)));

    // Between two notes far apart the pointer was still.
    const still = to.t - from.t > 0.1;
    const x = still ? from.x : from.x + (to.x - from.x) * p;
    const y = still ? from.y : from.y + (to.y - from.y) * p;

    for (const [keys, value] of [
      [tx, Math.round(x - first.x)],
      [ty, Math.round(y - first.y)],
    ] as const) {
      const last = keys.at(-1);

      if (last?.value === value) continue;

      // Hold where it was until the picture before it moves.
      if (last !== undefined && last.at < frame - 1) {
        keys.push({ at: frame - 1, value: last.value });
      }

      keys.push({ at: frame, value });
    }
  }

  return { tx, ty };
};

/**
 * A picture's fades as opacity keys, since Bloodshot's own fade_in and fade_out
 * only change sound. A clip too short for both shares its frames between them.
 */
const fades = (duration: number, fadeIn: number, fadeOut: number): Key[] => {
  // The last frame drawn, so a fade out has to reach nothing there.
  const last = Math.max(0, duration - 1);
  const scale = Math.min(1, last / (fadeIn + fadeOut || 1));
  const up = Math.floor(fadeIn * scale);
  const down = Math.min(fadeOut, last - up);
  const keys: Key[] = [];

  if (up > 0) keys.push({ at: 0, value: 0 }, { at: up, value: 1 });

  if (down > 0) {
    if (up === 0 || last - down > up) keys.push({ at: last - down, value: 1 });

    keys.push({ at: last, value: 0 });
  }

  return keys;
};

export const buildProject = (
  demo: Demo,
  takes: readonly Take[],
  cards: ReadonlyMap<string, Card>,
  colors: { readonly background: string; readonly border: string },
): Built => {
  const media: Record<string, Source> = {};
  const clips: Clip[] = [];
  const roles = new Map<string, Role>();
  const textSizes = new Map<string, number>();
  const markers: Record<string, number> = {};
  const captions: Cue[] = [];
  const ends = new Map<string, number>();
  const said = new Map(demo.steps.map((step) => [step.id, step.caption]));

  const add = (
    source: Source,
    clip: Omit<Clip, "src" | "in">,
    role: Role = "other",
  ) => {
    const { fade_in = 0, fade_out = 0, ...picture } = clip;
    const opacity = fades(picture.duration, fade_in, fade_out);

    media[clip.id] = source;
    clips.push({
      ...picture,
      ...(opacity.length > 0 && {
        transform: { ...picture.transform, opacity },
      }),
      src: clip.id,
      in: 0,
    });
    roles.set(clip.id, role);
  };

  const card = (name: string) => {
    const found = cards.get(name);

    if (found === undefined) throw new Error(`No card was drawn for ${name}`);

    return found;
  };

  /** Places a card at its own size, so it's never scaled up. */
  const place = (
    id: string,
    name: string,
    x: number,
    y: number,
    clip: Pick<Clip, "track" | "at" | "duration"> & Partial<Clip>,
    role: Role = "other",
  ) => {
    const { file, width, height, textSize } = card(name);

    add(file, { ...clip, id, rect: [even(x), even(y), width, height] }, role);

    if (textSize !== undefined) textSizes.set(id, textSize);
  };

  const titleFrames = seconds(2.2);

  markers["title"] = 0;
  // The first picture is the poster wherever the file is shared, so the title
  // doesn't fade in.
  place("title", "title", 0, 0, {
    track: 3,
    at: 0,
    duration: titleFrames,
    fade_out: 8,
  });

  let start = titleFrames;

  for (const take of takes) {
    const frames = Math.floor(take.duration * rate);
    const x = even((stage.width - take.width) / 2);
    const y = even((band - take.height) / 2);
    // With no end card a player rests on the last frame, so the last recording
    // stays up instead of fading out.
    const holds = demo.end.length === 0 && take === takes.at(-1);
    const fade = { fade_in: 8, fade_out: holds ? 0 : 8 };
    const span = { at: start, duration: frames };

    const shades = take.background.filter((shade) => shade.at < frames);

    // One panel for each color the page's edge has, end to end.
    for (const [index, { at, color }] of shades.entries()) {
      const end = shades[index + 1]?.at ?? frames;

      add(
        { type: "solid", color, radius: 24 },
        {
          id: `${take.id}.panel${index === 0 ? "" : `.${index}`}`,
          track: 1,
          at: start + at,
          duration: end - at,
          fade_in: index === 0 ? Math.min(fade.fade_in, end - at) : 0,
          fade_out:
            index === shades.length - 1 ? Math.min(fade.fade_out, end - at) : 0,
          rect: [x - pad, y - pad, take.width + pad * 2, take.height + pad * 2],
          effects: [
            {
              type: "frame",
              radius: 24,
              border_width: 2,
              // Bloodshot takes the border in linear light.
              border: [
                ...[1, 3, 5].map((from) => {
                  const value =
                    Number.parseInt(colors.border.slice(from, from + 2), 16) /
                    255;

                  return value <= 0.04045
                    ? value / 12.92
                    : ((value + 0.055) / 1.055) ** 2.4;
                }),
                1,
              ],
            },
          ],
        },
      );
    }

    add(take.video, {
      id: `${take.id}.shot`,
      track: 2,
      ...span,
      ...fade,
      rect: [x, y, take.width, take.height],
    });

    const label = cards.get(`label.${take.view}`);

    if (label !== undefined) {
      place(`${take.id}.label`, label.id, x - pad - label.width - 40, y, {
        track: 8,
        ...span,
        ...fade,
      });
    }

    const at = (t: number) => start + Math.min(frames - 1, seconds(t));

    const opens = (index: number) => {
      const mark = take.steps[index];

      if (mark === undefined) return start + frames;

      return index === 0 ? start : at(mark.start);
    };

    let caption: Card | undefined;

    take.steps.forEach((mark, index) => {
      const from = opens(index);
      const until = opens(index + 1);
      const text = said.get(mark.id);
      const before = take.steps[index - 1];

      markers[mark.id] = from;
      ends.set(mark.id, Math.max(from, until - 12) / rate);

      // A caption stays up over the steps that keep it.
      if (
        text !== undefined &&
        (before === undefined || said.get(before.id) !== text)
      ) {
        let last = index + 1;

        while (said.get(take.steps[last]?.id ?? "") === text) last++;

        const to = opens(last);

        caption = card(`caption.${mark.id}`);
        captions.push({ from: from / rate, to: to / rate, text });
        place(
          `caption.${mark.id}`,
          caption.id,
          (stage.width - caption.width) / 2,
          band + (stage.height - band - caption.height) / 2,
          {
            track: 3,
            at: from,
            duration: to - from,
            fade_in: 6,
            fade_out: holds && to === start + frames ? 0 : 6,
          },
          "caption",
        );
      }

      // The caption stays in the middle, with the key caps beside it.
      const beside =
        caption === undefined
          ? undefined
          : (stage.width + caption.width) / 2 + 32;

      mark.keys.forEach((press, count) => {
        const key = card(`key.${press.key}`);
        const down = at(press.t);
        const after = mark.keys[count + 1];

        const up = Math.min(
          after === undefined ? until : at(after.t),
          down + seconds(1.2),
        );

        if (up <= down) return;

        place(
          `key.${mark.id}.${count}`,
          key.id,
          beside ?? (stage.width - key.width) / 2,
          band + (stage.height - band - key.height) / 2,
          {
            track: 4,
            at: down,
            duration: up - down,
            // A small dip as it goes down.
            transform: {
              ty: [
                { at: 0, value: 5 },
                { at: Math.min(4, up - down - 1) || 1, value: 0 },
              ],
            },
          },
          "keys",
        );
      });

      if (mark.highlight !== undefined) {
        const ring = card(`highlight.${mark.id}`);
        const box: Box = mark.highlight;
        const shown = at(mark.start + 0.3);
        // A press may move what it's around, so the box goes as it's pressed.
        const pressed = mark.presses[0];

        const gone = Math.min(
          until,
          shown + seconds(1.8),
          pressed === undefined ? until : at(pressed.t),
        );

        place(
          `highlight.${mark.id}`,
          ring.id,
          x + box.x + box.width / 2 - ring.width / 2,
          y + box.y + box.height / 2 - ring.height / 2,
          {
            track: 5,
            at: shown,
            duration: gone - shown,
            fade_in: 6,
            fade_out: 6,
          },
          "highlight",
        );
      }

      mark.presses.forEach((press, count) => {
        const ring = card("press");
        const down = at(press.t);
        const duration = Math.min(seconds(0.4), start + frames - down);

        place(
          `press.${mark.id}.${count}`,
          ring.id,
          x + press.x - ring.width / 2,
          y + press.y - ring.height / 2,
          {
            track: 6,
            at: down,
            duration,
            fade_out: Math.min(8, duration),
            transform: {
              scale_x: [
                { at: 0, value: 0.4 },
                { at: duration - 1, value: 1 },
              ],
              scale_y: [
                { at: 0, value: 0.4 },
                { at: duration - 1, value: 1 },
              ],
            },
          },
        );
      });
    });

    const first = take.pointer[0];

    if (!take.touch && first !== undefined) {
      // The arrow's tip is at 5, 2.5 of its 28 unit box, drawn 56 pixels wide.
      place(
        `${take.id}.pointer`,
        "pointer",
        x + first.x - 10,
        y + first.y - 5,
        {
          track: 7,
          ...span,
          ...fade,
          transform: path(take.pointer, frames),
        },
        "pointer",
      );
    }

    start += frames;
  }

  const endFrames = demo.end.length === 0 ? 0 : seconds(2.4);

  if (endFrames > 0) {
    markers["end"] = start;
    place("end", "end", 0, 0, {
      track: 3,
      at: start,
      duration: endFrames,
      fade_in: 8,
    });
  }

  add(
    { type: "solid", color: colors.background },
    { id: "background", track: 0, at: 0, duration: start + endFrames },
  );

  return {
    project: {
      version: 1,
      size: [stage.width, stage.height],
      rate: String(rate),
      media,
      clips,
      markers,
    },
    roles,
    textSizes,
    captions,
    ends,
  };
};
