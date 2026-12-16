/**
 * Schemas and types for `groundwork-pages video perform`: shot lists, logged
 * input events, capture metadata and `auto-editor` timelines.
 *
 * @module
 */
import { Schema } from "effect";

import { videoModes, type VideoMode } from "./video-sweep.ts";

/** Visual style for a performed video page: flat (`technical`) or framed (`release`). */
export type PerformKind = "technical" | "release";

/** How much keyboard input `video perform` logs during a take. */
export type KeyLogMode = "shortcuts" | "all" | "none";

/** How shot-list prompts are shown to the performer while recording. */
export type PromptMode = "auto" | "notify" | "terminal" | "none";

/** A rectangle in logical desktop coordinates. */
export interface CaptureRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** One Hyprland monitor as returned by `hyprctl monitors -j`. */
export interface MonitorInfo {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly transform: number;
  readonly reserved: readonly [number, number, number, number];
  readonly focused: boolean;
}

/** One step in a perform shot list. */
export interface ShotStep {
  readonly prompt: string;
  readonly caption?: string | undefined;
  readonly label?: string | undefined;
}

/** A 3 to 5 step shot list written by an agent or performer before a take. */
export interface ShotList {
  readonly title?: string | undefined;
  readonly kind?: PerformKind | undefined;
  readonly theme?: string | undefined;
  readonly mode?: VideoMode | undefined;
  readonly fps?: number | undefined;
  readonly size?: string | undefined;
  readonly steps: readonly ShotStep[];
}

const CaptureRectSchema = Schema.Struct({
  x: Schema.Number,
  y: Schema.Number,
  width: Schema.Number,
  height: Schema.Number,
});

const MonitorInfoSchema = Schema.Struct({
  name: Schema.String,
  x: Schema.Number,
  y: Schema.Number,
  width: Schema.Number,
  height: Schema.Number,
  scale: Schema.Number,
  transform: Schema.Number,
  reserved: Schema.Tuple([
    Schema.Number,
    Schema.Number,
    Schema.Number,
    Schema.Number,
  ]),
  focused: Schema.Boolean,
});

const ShotStepSchema = Schema.Struct({
  prompt: Schema.String,
  caption: Schema.optionalKey(Schema.String),
  label: Schema.optionalKey(Schema.String),
});

const ShotListSchema = Schema.Struct({
  title: Schema.optionalKey(Schema.String),
  kind: Schema.optionalKey(Schema.Literals(["technical", "release"])),
  theme: Schema.optionalKey(Schema.String),
  mode: Schema.optionalKey(Schema.Literals(videoModes)),
  fps: Schema.optionalKey(Schema.Number),
  size: Schema.optionalKey(Schema.String),
  steps: Schema.Array(ShotStepSchema),
});

const decodeShotListUnknown = Schema.decodeUnknownSync(ShotListSchema);

/** Parses a shot list file from JSON or YAML text. */
export const parseShotListText = (text: string, path: string): ShotList => {
  const lower = path.toLowerCase();

  const parsed =
    lower.endsWith(".yaml") || lower.endsWith(".yml")
      ? Bun.YAML.parse(text)
      : JSON.parse(text);

  const decoded = decodeShotListUnknown(parsed);

  if (decoded.steps.length === 0) {
    throw new Error("Shot list must include at least one step.");
  }

  return decoded;
};

/** Pointer sample logged during a take, in logical desktop coordinates. */
export interface PointerEvent {
  readonly type: "pointer";
  /** Seconds since recording start. */
  readonly t: number;
  readonly x: number;
  readonly y: number;
}

/** Mouse button event logged during a take. */
export interface ClickEvent {
  readonly type: "click";
  readonly t: number;
  readonly button: "left" | "right" | "middle";
  readonly pressed: boolean;
  readonly x: number;
  readonly y: number;
}

/** Scroll wheel event logged during a take. */
export interface ScrollEvent {
  readonly type: "scroll";
  readonly t: number;
  readonly axis: "vertical" | "horizontal";
  readonly delta: number;
}

/** Filtered key event logged during a take. */
export interface KeyEvent {
  readonly type: "key";
  readonly t: number;
  /** Canonical key label (for example `Ctrl`, `S`, `Enter`, `Esc`). */
  readonly key: string;
  readonly pressed: boolean;
  /** Modifier keys held when this key was pressed. */
  readonly modifiers?: readonly string[] | undefined;
}

/** Performer advanced to a shot-list step during the take. */
export interface StepEvent {
  readonly type: "step";
  readonly t: number;
  readonly index: number;
  readonly prompt: string;
  readonly caption: string;
  readonly label?: string | undefined;
}

/** One line in `events.jsonl`. */
export type PerformEvent =
  PointerEvent | ClickEvent | ScrollEvent | KeyEvent | StepEvent;

const PointerEventSchema = Schema.Struct({
  type: Schema.Literal("pointer"),
  t: Schema.Number,
  x: Schema.Number,
  y: Schema.Number,
});

const ClickEventSchema = Schema.Struct({
  type: Schema.Literal("click"),
  t: Schema.Number,
  button: Schema.Literals(["left", "right", "middle"]),
  pressed: Schema.Boolean,
  x: Schema.Number,
  y: Schema.Number,
});

const ScrollEventSchema = Schema.Struct({
  type: Schema.Literal("scroll"),
  t: Schema.Number,
  axis: Schema.Literals(["vertical", "horizontal"]),
  delta: Schema.Number,
});

const KeyEventSchema = Schema.Struct({
  type: Schema.Literal("key"),
  t: Schema.Number,
  key: Schema.String,
  pressed: Schema.Boolean,
  modifiers: Schema.optionalKey(Schema.Array(Schema.String)),
});

const StepEventSchema = Schema.Struct({
  type: Schema.Literal("step"),
  t: Schema.Number,
  index: Schema.Number,
  prompt: Schema.String,
  caption: Schema.String,
  label: Schema.optionalKey(Schema.String),
});

const PerformEventSchema = Schema.Union([
  PointerEventSchema,
  ClickEventSchema,
  ScrollEventSchema,
  KeyEventSchema,
  StepEventSchema,
]);

const decodeEventUnknown = Schema.decodeUnknownSync(PerformEventSchema);

/** Parses `events.jsonl` lines into typed `PerformEvent` records. */
export const parseEventsJsonl = (text: string): readonly PerformEvent[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => decodeEventUnknown(JSON.parse(line)));

/** Serializes events to newline-delimited JSON. */
export const formatEventsJsonl = (events: readonly PerformEvent[]): string =>
  events.map((event) => JSON.stringify(event)).join("\n") +
  (events.length > 0 ? "\n" : "");

/** Metadata saved beside `raw.mp4` and `events.jsonl` so `video cut` can re-run cleanly. */
export interface PerformTakeMeta {
  readonly title: string;
  readonly kind: PerformKind;
  readonly theme: string;
  readonly mode: VideoMode;
  readonly fps: number;
  readonly size: string;
  readonly monitor: MonitorInfo;
  readonly captureRect: CaptureRect;
  readonly rawDuration: number;
  readonly hasAudio: boolean;
  readonly keyLogMode: KeyLogMode;
  readonly shotList: ShotList;
}

const PerformTakeMetaSchema = Schema.Struct({
  title: Schema.String,
  kind: Schema.Literals(["technical", "release"]),
  theme: Schema.String,
  mode: Schema.Literals(videoModes),
  fps: Schema.Number,
  size: Schema.String,
  monitor: MonitorInfoSchema,
  captureRect: CaptureRectSchema,
  rawDuration: Schema.Number,
  hasAudio: Schema.Boolean,
  keyLogMode: Schema.Literals(["shortcuts", "all", "none"]),
  shotList: ShotListSchema,
});

const decodeTakeMetaUnknown = Schema.decodeUnknownSync(PerformTakeMetaSchema);

/** Parses `take.json` text into a validated `PerformTakeMeta` object. */
export const parseTakeMetaText = (text: string): PerformTakeMeta =>
  decodeTakeMetaUnknown(JSON.parse(text));

const AutoEditorV3ClipSchema = Schema.Struct({
  start: Schema.Number,
  dur: Schema.Number,
  offset: Schema.Number,
  effects: Schema.optionalKey(Schema.Array(Schema.String)),
});

const AutoEditorV3Schema = Schema.Struct({
  version: Schema.Literal("3"),
  timebase: Schema.String,
  v: Schema.Array(Schema.Array(AutoEditorV3ClipSchema)),
});

const AutoEditorV1Schema = Schema.Struct({
  version: Schema.Literal("1"),
  timebase: Schema.optionalKey(Schema.String),
  tb: Schema.optionalKey(Schema.String),
  chunks: Schema.Array(
    Schema.Tuple([Schema.Number, Schema.Number, Schema.Number]),
  ),
});

const AutoEditorTimelineSchema = Schema.Union([
  AutoEditorV3Schema,
  AutoEditorV1Schema,
]);

/** Decoded `auto-editor` v3 or v1 timeline document. */
export type AutoEditorTimeline = Schema.Schema.Type<
  typeof AutoEditorTimelineSchema
>;

const decodeTimelineUnknown = Schema.decodeUnknownSync(
  AutoEditorTimelineSchema,
);

/** Parses `auto-editor` v3 or v1 JSON text into a typed timeline. */
export const parseAutoEditorTimelineText = (text: string): AutoEditorTimeline =>
  decodeTimelineUnknown(JSON.parse(text));

/** Focused window metadata from `hyprctl activewindow -j`. */
export interface ActiveWindowInfo {
  readonly class?: string | undefined;
  readonly title?: string | undefined;
}

const RawMonitorSchema = Schema.Struct({
  name: Schema.String,
  x: Schema.Number,
  y: Schema.Number,
  width: Schema.Number,
  height: Schema.Number,
  scale: Schema.Number,
  transform: Schema.optionalKey(Schema.Number),
  reserved: Schema.optionalKey(
    Schema.Tuple([Schema.Number, Schema.Number, Schema.Number, Schema.Number]),
  ),
  focused: Schema.optionalKey(Schema.Boolean),
});

const decodeMonitorsUnknown = Schema.decodeUnknownSync(
  Schema.Array(RawMonitorSchema),
);

/** Parses `hyprctl monitors -j` output into normalized `MonitorInfo` records. */
export const parseHyprMonitorsJson = (raw: string): readonly MonitorInfo[] =>
  decodeMonitorsUnknown(JSON.parse(raw)).map((item) => ({
    name: item.name,
    x: item.x,
    y: item.y,
    width: item.width,
    height: item.height,
    scale: item.scale || 1,
    transform: item.transform ?? 0,
    reserved: item.reserved ?? [0, 0, 0, 0],
    focused: item.focused === true,
  }));

const ActiveWindowSchema = Schema.Struct({
  class: Schema.optionalKey(Schema.String),
  title: Schema.optionalKey(Schema.String),
});

const decodeActiveWindowUnknown = Schema.decodeUnknownSync(ActiveWindowSchema);

/** Parses `hyprctl activewindow -j` output. */
export const parseActiveWindowJson = (raw: string): ActiveWindowInfo =>
  decodeActiveWindowUnknown(JSON.parse(raw));

const FfprobeOutputSchema = Schema.Struct({
  streams: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        width: Schema.optionalKey(Schema.Number),
        height: Schema.optionalKey(Schema.Number),
        duration: Schema.optionalKey(Schema.String),
      }),
    ),
  ),
  format: Schema.optionalKey(
    Schema.Struct({
      duration: Schema.optionalKey(Schema.String),
    }),
  ),
});

const decodeFfprobeOutput = Schema.decodeUnknownSync(FfprobeOutputSchema);

/** Dimensions and duration read from a video file via `ffprobe`. */
export interface VideoProbeInfo {
  readonly width: number;
  readonly height: number;
  readonly duration: number;
}

/** Parses `ffprobe -of json` output into `VideoProbeInfo`. */
export const parseFfprobeJson = (
  raw: string,
  videoPath: string,
): VideoProbeInfo => {
  const parsed = decodeFfprobeOutput(JSON.parse(raw));
  const stream = parsed.streams?.[0];
  const width = Number(stream?.width ?? 0);
  const height = Number(stream?.height ?? 0);
  const duration = Number(stream?.duration ?? parsed.format?.duration ?? 0);

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error(`Could not read video dimensions from ${videoPath}`);
  }

  return {
    width,
    height,
    duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
  } satisfies VideoProbeInfo;
};

/** One kept interval mapping source video seconds onto cut video seconds. */
export interface KeptSegment {
  readonly sourceStart: number;
  readonly sourceEnd: number;
  readonly cutStart: number;
  readonly cutEnd: number;
  readonly speed: number;
}
