/**
 * A take: what `video perform` leaves beside `raw.mp4`, and `demo` reads.
 * `events.jsonl` holds the logged input and `take.json` what was captured.
 *
 * @module
 */
import { Schema } from "effect";

/** How much keyboard input `video perform` logs during a take. */
export type KeyLogMode = "shortcuts" | "all" | "none";

/** A rectangle in logical desktop coordinates. */
export interface CaptureRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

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

/** What `take.json` records about the capture. */
export interface PerformTakeMeta {
  readonly captureRect: CaptureRect;
  readonly keyLogMode: KeyLogMode;
}

// Keys an older version wrote are ignored, so its takes still read.
const PerformTakeMetaSchema = Schema.Struct({
  captureRect: Schema.Struct({
    x: Schema.Number,
    y: Schema.Number,
    width: Schema.Number,
    height: Schema.Number,
  }),
  keyLogMode: Schema.Literals(["shortcuts", "all", "none"]),
});

const decodeTakeMetaUnknown = Schema.decodeUnknownSync(PerformTakeMetaSchema);

/** Parses `take.json` text into a validated `PerformTakeMeta` object. */
export const parseTakeMetaText = (text: string): PerformTakeMeta =>
  decodeTakeMetaUnknown(JSON.parse(text));
