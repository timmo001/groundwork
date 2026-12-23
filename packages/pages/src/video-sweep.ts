/**
 * Pure math and data helpers for Groundwork video timing sweeps, key frames,
 * cursor waypoints and stage dimensions. Kept free of DOM and Playwright so
 * both the browser elements and the Node/Bun CLI checks share the same rules.
 *
 * @module
 */

/** Unit displayed on a timing sweep's x-axis. */
export type TimingUnit = "s" | "ms";

/** Groundwork semantic tones available for timing bars and highlights. */
export type TimingTone =
  "neutral" | "accent" | "info" | "success" | "warning" | "danger";

/** One measured span within a timing lane, in the chart's unit. */
export interface TimingSpan {
  readonly start: number;
  readonly end: number;
  readonly label?: string | undefined;
  readonly tone?: TimingTone | undefined;
}

/** One lane (row) plotted on a `<gw-timing-sweep>`. */
export interface TimingLane {
  readonly label: string;
  readonly sublabel?: string | undefined;
  readonly tone?: TimingTone | undefined;
  /** Total duration of this lane in the chart's unit. */
  readonly total: number;
  /** Optional individual spans (such as assistant turns) plotted along the lane. */
  readonly spans?: readonly TimingSpan[] | undefined;
  /** Short callout shown beside or after the bar once the lane finishes. */
  readonly summary?: string | undefined;
}

/** A declared moment to capture and inspect during `video check`. */
export interface VideoKeyframe {
  readonly time: number;
  readonly label: string;
}

/** Output stage dimensions in pixels. */
export interface VideoSize {
  readonly width: number;
  readonly height: number;
}

/** A cursor waypoint along the shared timeline. */
export interface CursorWaypoint {
  readonly t: number;
  readonly x?: number | undefined;
  readonly y?: number | undefined;
  readonly target?: string | undefined;
  readonly click?: boolean | undefined;
}

/** Resolved cursor pose at a single frame. */
export interface CursorPose {
  readonly x: number;
  readonly y: number;
  readonly pressed: boolean;
  readonly visible: boolean;
}

const epsilon = 1e-6;

/** Converts a value in `unit` to seconds. */
export const toSeconds = (value: number, unit: TimingUnit): number =>
  unit === "ms" ? value / 1000 : value;

/** Converts seconds to a value in `unit`. */
export const fromSeconds = (seconds: number, unit: TimingUnit): number =>
  unit === "ms" ? seconds * 1000 : seconds;

/**
 * Whether an axis maximum is a positive whole multiple of its tick step.
 * Avoids uneven final intervals and colliding tick labels.
 */
export const isAxisValid = (max: number, step: number): boolean => {
  if (
    !Number.isFinite(max) ||
    !Number.isFinite(step) ||
    max <= 0 ||
    step <= 0
  ) {
    return false;
  }

  const ratio = max / step;
  const rounded = Math.round(ratio);

  return rounded >= 1 && Math.abs(ratio - rounded) < epsilon;
};

/**
 * Computes exact tick positions from `0` to `max` in increments of `step`.
 * Returns an empty array when the axis is invalid.
 */
export const axisTicks = (max: number, step: number): readonly number[] => {
  if (!isAxisValid(max, step)) return [];

  const count = Math.round(max / step);
  const ticks: number[] = [];

  for (let i = 0; i <= count; i += 1) {
    const raw = i === count ? max : i * step;

    // Trim IEEE 754 noise such as 0.30000000000000004
    ticks.push(Number(raw.toPrecision(12)));
  }

  return ticks;
};

/**
 * Suggests a constant playback multiplier for a timing sweep: 1:1 when the
 * axis fits within about 2 seconds, otherwise a clean integer multiplier that
 * sweeps the axis in roughly 2 to 3 seconds.
 */
export const recommendedSpeed = (maxSeconds: number): number => {
  if (!Number.isFinite(maxSeconds) || maxSeconds <= 2) return 1;

  const target = maxSeconds / 2.5;
  const candidates = [2, 4, 5, 10, 15, 20, 25, 30, 50, 60, 100, 120];

  for (const candidate of candidates) {
    if (candidate >= target) return candidate;
  }

  return Math.ceil(target / 10) * 10;
};

/** How many video seconds a sweep takes at constant `speed`. */
export const sweepDuration = (maxSeconds: number, speed: number): number => {
  if (
    !Number.isFinite(maxSeconds) ||
    !Number.isFinite(speed) ||
    maxSeconds <= 0 ||
    speed <= 0
  ) {
    return 0;
  }

  return maxSeconds / speed;
};

/**
 * Current axis value (in `unit`) at `stageTime` (in seconds), advancing at a
 * constant linear speed from `start` until `maxValue`.
 */
export const sweepValue = (
  stageTime: number,
  start: number,
  maxValue: number,
  unit: TimingUnit,
  speed: number,
): number => {
  if (
    !Number.isFinite(stageTime) ||
    !Number.isFinite(start) ||
    !Number.isFinite(maxValue) ||
    !Number.isFinite(speed) ||
    maxValue <= 0 ||
    speed <= 0
  ) {
    return 0;
  }

  const elapsed = stageTime - start;

  if (elapsed <= 0) return 0;

  const current = fromSeconds(elapsed * speed, unit);

  return Math.min(maxValue, current);
};

/**
 * Playhead opacity at `stageTime`: hidden before `start`, `1` during the
 * sweep, fading linearly to `0` over `fadeOutSeconds` (~0.2 s by default)
 * after the sweep finishes so it never crosses callout labels during the hold.
 */
export const playheadOpacity = (
  stageTime: number,
  start: number,
  sweepSeconds: number,
  fadeOutSeconds = 0.2,
): number => {
  if (
    !Number.isFinite(stageTime) ||
    !Number.isFinite(start) ||
    !Number.isFinite(sweepSeconds) ||
    sweepSeconds <= 0
  ) {
    return 0;
  }

  if (stageTime < start) return 0;

  const end = start + sweepSeconds;

  if (stageTime <= end) return 1;

  if (fadeOutSeconds <= 0) return 0;

  const fadeProgress = (stageTime - end) / fadeOutSeconds;

  return fadeProgress >= 1 ? 0 : Math.max(0, 1 - fadeProgress);
};

/** How many decimals `step` is written with, up to three. */
const stepDecimals = (step: number): number =>
  [0, 1, 2].find((digits) => {
    const scaled = step * 10 ** digits;

    return Math.abs(scaled - Math.round(scaled)) < epsilon;
  }) ?? 3;

/**
 * Formats an axis or elapsed value concisely in its unit. A tick's `step`
 * keeps the decimals its label needs, so 0.25 doesn't read as 0.3.
 */
export const formatAxisValue = (
  value: number,
  unit: TimingUnit,
  step?: number,
): string => {
  if (!Number.isFinite(value)) return `0${unit}`;

  if (step !== undefined) {
    return `${value.toLocaleString("en-US", { maximumFractionDigits: stepDecimals(step) })} ${unit}`;
  }

  if (unit === "ms") {
    return `${Math.round(value).toLocaleString("en-US")} ms`;
  }

  const rounded =
    Math.abs(value - Math.round(value)) < 0.05
      ? Math.round(value).toLocaleString("en-US")
      : value.toFixed(1);

  return `${rounded} s`;
};

/** Formats a timing sweep speed multiplier (`1:1` or `20x`). */
export const formatSpeedLabel = (speed: number): string => {
  if (!Number.isFinite(speed) || Math.abs(speed - 1) < epsilon) return "1:1";

  const rounded =
    Math.abs(speed - Math.round(speed)) < epsilon
      ? String(Math.round(speed))
      : speed.toFixed(1);

  return `${rounded}x`;
};

/**
 * Computes the standard mid-sweep and end-hold key frames for a timing sweep.
 */
export const sweepKeyframes = (options: {
  readonly start: number;
  readonly max: number;
  readonly unit: TimingUnit;
  readonly speed: number;
  readonly fadeOut?: number | undefined;
  readonly hold?: number | undefined;
  readonly prefix?: string | undefined;
}): readonly VideoKeyframe[] => {
  const maxSecs = toSeconds(options.max, options.unit);
  const sweepSecs = sweepDuration(maxSecs, options.speed);
  const fadeOut = options.fadeOut ?? 0.2;
  const hold = options.hold ?? 2;
  const labelPrefix = options.prefix ? `${options.prefix} ` : "";

  const mid = Number((options.start + sweepSecs * 0.5).toFixed(3));

  const endHold = Number(
    (options.start + sweepSecs + fadeOut + Math.max(0.2, hold * 0.5)).toFixed(
      3,
    ),
  );

  return [
    { time: mid, label: `${labelPrefix}mid-sweep` },
    { time: endHold, label: `${labelPrefix}end-hold` },
  ];
};

/** Color mode a video page can render in, as the themes define them. */
export type VideoMode = "dark" | "darker" | "light";

/** Every mode `--mode` and `<gw-video-stage mode>` accept. */
export const videoModes: readonly VideoMode[] = ["dark", "darker", "light"];

/** Narrows a string to a `VideoMode`, or `undefined`. */
export const parseVideoMode = (
  raw: string | undefined,
): VideoMode | undefined => videoModes.find((mode) => mode === raw);

/**
 * Document sizes and where each fits: 16:9 for the Inbox, pull requests and
 * docs; 4:5 for a feed or a phone-first release card; 9:16 for stories and
 * shorts.
 */
export const videoSizes = {
  landscape: { width: 1920, height: 1080 },
  portrait: { width: 1080, height: 1350 },
  vertical: { width: 1080, height: 1920 },
} as const satisfies Record<string, VideoSize>;

/** Cubic-bezier control points of the motion token easings. */
export const videoEasings = {
  standard: [0.2, 0, 0, 1],
  enter: [0.05, 0.7, 0.1, 1],
  exit: [0.3, 0, 0.8, 0.15],
} as const;

/** Names of the token easings `ease` and `tween` take. */
export type VideoEasing = keyof typeof videoEasings;

/**
 * Motion durations sized for video, in seconds. The UI tokens (0.075 to
 * 0.35 s) are too quick to follow on screen.
 */
export const videoMotion = {
  quick: 0.3,
  normal: 0.6,
  slow: 1,
  linger: 1.5,
} as const;

/** Evaluates a CSS `cubic-bezier(x1, y1, x2, y2)` at progress `t` (0 to 1). */
export const cubicBezier = (
  [x1, y1, x2, y2]: readonly [number, number, number, number],
  t: number,
): number => {
  if (!Number.isFinite(t) || t <= 0) return 0;

  if (t >= 1) return 1;

  const axis = (a: number, b: number, s: number) =>
    3 * a * (1 - s) ** 2 * s + 3 * b * (1 - s) * s ** 2 + s ** 3;

  let low = 0;
  let high = 1;

  for (let i = 0; i < 40; i += 1) {
    const mid = (low + high) / 2;

    if (axis(x1, x2, mid) < t) low = mid;
    else high = mid;
  }

  return axis(y1, y2, (low + high) / 2);
};

/** Eases progress `t` (0 to 1) along one of the motion token curves. */
export const ease = (t: number, easing: VideoEasing = "standard"): number =>
  cubicBezier(videoEasings[easing], t);

/**
 * Tweens from `from` to `to` at stage time `time`, starting at `start` and
 * lasting `duration` seconds, along a token easing.
 */
export const tween = (
  time: number,
  from: number,
  to: number,
  start: number,
  duration: number = videoMotion.normal,
  easing: VideoEasing = "standard",
): number =>
  from +
  (to - from) *
    ease(duration <= 0 ? 1 : Math.min(1, (time - start) / duration), easing);

/** Parses a `<width>x<height>` string into positive integer dimensions. */
export const parseSize = (raw: string): VideoSize => {
  const named = Object.entries(videoSizes).find(([name]) => name === raw);

  if (named !== undefined) return named[1];
  const match = /^(\d+)x(\d+)$/i.exec(raw.trim());

  if (match === null) {
    throw new Error(
      `Invalid --size "${raw}": expected <width>x<height> (for example 1920x1080), or landscape, portrait or vertical`,
    );
  }

  const width = Number.parseInt(match[1] ?? "", 10);
  const height = Number.parseInt(match[2] ?? "", 10);

  if (width < 64 || height < 64 || width > 7680 || height > 4320) {
    throw new Error(
      `Invalid --size "${raw}": width and height must be between 64 and 7680x4320`,
    );
  }

  return { width, height };
};

const easeInOutCubic = (p: number): number =>
  p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;

/**
 * Interpolates a cursor's position and pressed state from resolved waypoints.
 * Waypoints are sorted by `t`; click holds for `clickDuration` seconds.
 */
export const interpolateWaypoints = (
  waypoints: readonly {
    readonly t: number;
    readonly x: number;
    readonly y: number;
    readonly click?: boolean | undefined;
  }[],
  time: number,
  clickDuration = 0.18,
): CursorPose => {
  if (waypoints.length === 0) {
    return { x: 0, y: 0, pressed: false, visible: false };
  }

  const sorted = waypoints.toSorted((a, b) => a.t - b.t);
  const first = sorted[0];

  if (first === undefined || time < first.t) {
    return {
      x: first?.x ?? 0,
      y: first?.y ?? 0,
      pressed: false,
      visible: false,
    };
  }

  const last = sorted.at(-1);

  if (last !== undefined && time >= last.t) {
    return {
      x: last.x,
      y: last.y,
      pressed: last.click === true && time - last.t <= clickDuration,
      visible: true,
    };
  }

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const prev = sorted[i];
    const next = sorted[i + 1];

    if (prev === undefined || next === undefined) continue;

    if (time >= prev.t && time <= next.t) {
      const span = next.t - prev.t;
      const progress = span <= 0 ? 1 : easeInOutCubic((time - prev.t) / span);

      const pressed =
        (prev.click === true && time - prev.t <= clickDuration) ||
        (next.click === true && Math.abs(next.t - time) <= 0.02);

      return {
        x: prev.x + (next.x - prev.x) * progress,
        y: prev.y + (next.y - prev.y) * progress,
        pressed,
        visible: true,
      };
    }
  }

  return { x: first.x, y: first.y, pressed: false, visible: true };
};
