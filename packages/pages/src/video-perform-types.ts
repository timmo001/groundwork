/**
 * Schemas and types for what `groundwork-pages video perform` reads: shot
 * lists and what Hyprland reports. What it writes is in `take.ts`.
 *
 * @module
 */
import { Schema } from "effect";

/** How shot-list prompts are shown to the performer while recording. */
export type PromptMode = "auto" | "notify" | "terminal" | "none";

/** One Hyprland monitor as returned by `hyprctl monitors -j`. */
export interface MonitorInfo {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly transform: number;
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
  readonly fps?: number | undefined;
  readonly steps: readonly ShotStep[];
}

const ShotStepSchema = Schema.Struct({
  prompt: Schema.String,
  caption: Schema.optionalKey(Schema.String),
  label: Schema.optionalKey(Schema.String),
});

const ShotListSchema = Schema.Struct({
  fps: Schema.optionalKey(Schema.Number),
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
