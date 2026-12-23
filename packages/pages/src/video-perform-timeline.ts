/**
 * Pure timeline parsing, event time remapping, pointer jitter reduction, key
 * chord grouping and page scaffolding for `groundwork-pages video perform`.
 * Kept free of I/O and DOM so it is fast and deterministic to test.
 *
 * @module
 */
import type {
  AutoEditorTimeline,
  CaptureRect,
  KeptSegment,
  MonitorInfo,
  PerformEvent,
  PerformKind,
  ShotList,
} from "./video-perform-types.ts";
import type {
  CursorWaypoint,
  VideoKeyframe,
  VideoMode,
  VideoSize,
} from "./video-sweep.ts";

/** One timed key-cap cue for `<gw-video-keys>`. */
export interface PerformKeyCue {
  readonly start: number;
  readonly end: number;
  readonly keys: readonly string[];
}

/** One timed caption cue for `<gw-video-caption>`. */
export interface PerformCaptionCue {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** Video rectangle inside the stage (in stage pixels). */
export interface StageClipBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Normalized `[0, 1]` motion region for `auto-editor`. */
export interface MotionRegion {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Mapped overlays and key frames produced from a take's logged events. */
export interface MappedPerformEvents {
  readonly waypoints: readonly CursorWaypoint[];
  readonly keyCues: readonly PerformKeyCue[];
  readonly captionCues: readonly PerformCaptionCue[];
  readonly keyframes: readonly VideoKeyframe[];
}

/** Parses a rational timebase string such as `"60/1"` or `"30000/1001"`. */
export const parseTimebase = (raw: string): number => {
  const parts = raw.trim().split("/");

  if (parts.length === 2) {
    const num = Number(parts[0]);
    const den = Number(parts[1]);

    if (Number.isFinite(num) && Number.isFinite(den) && num > 0 && den > 0) {
      return num / den;
    }
  }

  const single = Number(raw);

  if (Number.isFinite(single) && single > 0) return single;

  throw new Error(`Invalid auto-editor timebase "${raw}"`);
};

const parseSpeedFromEffects = (
  effects: readonly string[] | undefined,
): number => {
  if (effects === undefined) return 1;

  let speed = 1;

  for (const item of effects) {
    if (item === "cut") return 0;

    const match = /^speed:([0-9]+(?:\.[0-9]+)?)$/.exec(item.trim());

    if (match !== null) {
      const value = Number(match[1]);

      if (Number.isFinite(value) && value > 0) speed *= value;
    }
  }

  return speed;
};

/**
 * Converts a decoded `auto-editor` `v3` or `v1` timeline into ordered kept
 * source-to-cut segments in seconds.
 */
export const parseAutoEditorTimeline = (
  timeline: AutoEditorTimeline,
): readonly KeptSegment[] => {
  if (timeline.version === "1") {
    const tb = parseTimebase(timeline.timebase ?? timeline.tb ?? "60/1");
    const segments: KeptSegment[] = [];
    let cutCursor = 0;

    for (const [startTick, endTick, speed] of timeline.chunks) {
      if (
        !Number.isFinite(startTick) ||
        !Number.isFinite(endTick) ||
        !Number.isFinite(speed) ||
        endTick <= startTick ||
        speed <= 0 ||
        speed >= 99999
      ) {
        continue;
      }

      const sourceStart = startTick / tb;
      const sourceEnd = endTick / tb;
      const cutDur = (sourceEnd - sourceStart) / speed;

      segments.push({
        sourceStart,
        sourceEnd,
        cutStart: cutCursor,
        cutEnd: cutCursor + cutDur,
        speed,
      });
      cutCursor += cutDur;
    }

    return segments;
  }

  const tb = parseTimebase(timeline.timebase);
  const firstTrack = timeline.v[0] ?? [];
  const segments: KeptSegment[] = [];

  for (const clip of firstTrack) {
    const speed = parseSpeedFromEffects(clip.effects);

    if (
      !Number.isFinite(clip.start) ||
      !Number.isFinite(clip.dur) ||
      !Number.isFinite(clip.offset) ||
      clip.dur <= 0 ||
      speed <= 0
    ) {
      continue;
    }

    const cutStart = clip.start / tb;
    const cutDur = clip.dur / tb;
    const sourceStart = clip.offset / tb;
    const sourceEnd = sourceStart + cutDur * speed;

    segments.push({
      sourceStart,
      sourceEnd,
      cutStart,
      cutEnd: cutStart + cutDur,
      speed,
    });
  }

  return segments.toSorted((a, b) => a.cutStart - b.cutStart);
};

/**
 * Maps a source timestamp (seconds in `raw.mp4`) onto the cut timeline
 * (seconds in `cut.mp4`), or `undefined` if it fell inside a cut-out pause.
 */
export const remapTime = (
  sourceTime: number,
  segments: readonly KeptSegment[],
): number | undefined => {
  if (!Number.isFinite(sourceTime) || sourceTime < 0) return undefined;

  for (const seg of segments) {
    if (sourceTime >= seg.sourceStart && sourceTime <= seg.sourceEnd) {
      return seg.cutStart + (sourceTime - seg.sourceStart) / seg.speed;
    }
  }

  return undefined;
};

/**
 * Maps a step boundary timestamp onto the cut timeline: if the performer
 * pressed next during a cut-out pause, snaps to the start of the next kept
 * segment (or the end of the previous one).
 */
export const remapStepTime = (
  sourceTime: number,
  segments: readonly KeptSegment[],
): number | undefined => {
  const exact = remapTime(sourceTime, segments);

  if (exact !== undefined) return exact;

  if (segments.length === 0) return undefined;

  for (const seg of segments) {
    if (sourceTime < seg.sourceStart) return seg.cutStart;
  }

  return segments.at(-1)?.cutEnd;
};

/**
 * Computes the exact box (in stage pixels) that `<gw-video-clip>` occupies
 * inside `<gw-video-stage>`, for both flat (`object-fit: contain`) and
 * `frame` (`--gw-video-frame-inset`) layouts.
 */
export const computeClipBox = (options: {
  readonly stageSize: VideoSize;
  readonly videoSize: VideoSize;
  readonly frame: boolean;
  readonly frameInset?: number | undefined;
}): StageClipBox => {
  const inset = options.frame ? (options.frameInset ?? 40) : 0;
  const availW = Math.max(1, options.stageSize.width - inset * 2);
  const availH = Math.max(1, options.stageSize.height - inset * 2);

  const aspect =
    options.videoSize.width > 0 && options.videoSize.height > 0
      ? options.videoSize.width / options.videoSize.height
      : 16 / 9;

  let width = availW;
  let height = width / aspect;

  if (height > availH) {
    height = availH;
    width = height * aspect;
  }

  return {
    left: (options.stageSize.width - width) / 2,
    top: (options.stageSize.height - height) / 2,
    width,
    height,
  };
};

/**
 * Computes `auto-editor`'s `motion` region fractions (`x, y, w, h` in `[0, 1]`)
 * so Hyprland's reserved bar edge (clock, status indicators) is ignored when
 * detecting still stretches.
 */
export const computeMotionRegion = (
  monitor: MonitorInfo,
  captureRect: CaptureRect,
): MotionRegion => {
  const [resLeft, resTop, resRight, resBottom] = monitor.reserved;
  const swapped = monitor.transform % 2 === 1;
  const monW = (swapped ? monitor.height : monitor.width) / monitor.scale;
  const monH = (swapped ? monitor.width : monitor.height) / monitor.scale;

  const safeLeft = monitor.x + resLeft;
  const safeTop = monitor.y + resTop;
  const safeRight = monitor.x + monW - resRight;
  const safeBottom = monitor.y + monH - resBottom;

  const capLeft = captureRect.x;
  const capTop = captureRect.y;
  const capRight = captureRect.x + captureRect.width;
  const capBottom = captureRect.y + captureRect.height;

  const interLeft = Math.max(capLeft, safeLeft);
  const interTop = Math.max(capTop, safeTop);
  const interRight = Math.min(capRight, safeRight);
  const interBottom = Math.min(capBottom, safeBottom);

  if (interRight <= interLeft || interBottom <= interTop) {
    return { x: 0, y: 0, w: 1, h: 1 } satisfies MotionRegion;
  }

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

  const x = clamp01((interLeft - capLeft) / captureRect.width);
  const y = clamp01((interTop - capTop) / captureRect.height);
  const w = clamp01((interRight - interLeft) / captureRect.width);
  const h = clamp01((interBottom - interTop) / captureRect.height);

  return {
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    w: Number(w.toFixed(4)),
    h: Number(h.toFixed(4)),
  } satisfies MotionRegion;
};

const round3 = (n: number) => Number(n.toFixed(3));
const round1 = (n: number) => Number(n.toFixed(1));

/**
 * Maps logged desktop events onto the cut video timeline and stage coordinate
 * system, dropping pointer jitter, grouping key chords and aligning draft
 * captions from the shot list.
 */
export const mapEventsToStage = (options: {
  readonly events: readonly PerformEvent[];
  readonly segments: readonly KeptSegment[];
  readonly captureRect: CaptureRect;
  readonly stageSize: VideoSize;
  readonly videoSize: VideoSize;
  readonly frame: boolean;
  readonly frameInset?: number | undefined;
  readonly shotList: ShotList;
  readonly cutDuration: number;
  /** Minimum pointer travel (in stage pixels) to keep an intermediate waypoint. */
  readonly minMovePx?: number | undefined;
  /** Minimum time spacing (seconds) between non-click pointer waypoints. */
  readonly minMoveInterval?: number | undefined;
  /** How long each key cue stays on screen (seconds). */
  readonly keyHoldSeconds?: number | undefined;
}): MappedPerformEvents => {
  const box = computeClipBox({
    stageSize: options.stageSize,
    videoSize: options.videoSize,
    frame: options.frame,
    frameInset: options.frameInset,
  });

  const toStage = (x: number, y: number) => {
    const nx = (x - options.captureRect.x) / options.captureRect.width;
    const ny = (y - options.captureRect.y) / options.captureRect.height;

    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return undefined;

    return {
      x: round1(box.left + nx * box.width),
      y: round1(box.top + ny * box.height),
    };
  };

  const minMovePx = options.minMovePx ?? 8;
  const minMoveInterval = options.minMoveInterval ?? 0.08;

  const rawPoints: {
    readonly t: number;
    readonly x: number;
    readonly y: number;
    readonly click: boolean;
  }[] = [];

  for (const ev of options.events) {
    if (ev.type === "pointer") {
      const cutT = remapTime(ev.t, options.segments);

      if (cutT === undefined) continue;

      const pt = toStage(ev.x, ev.y);

      if (pt === undefined) continue;

      rawPoints.push({ t: round3(cutT), x: pt.x, y: pt.y, click: false });
    } else if (ev.type === "click" && ev.pressed) {
      const cutT = remapTime(ev.t, options.segments);

      if (cutT === undefined) continue;

      const pt = toStage(ev.x, ev.y);

      if (pt === undefined) continue;

      rawPoints.push({ t: round3(cutT), x: pt.x, y: pt.y, click: true });
    }
  }

  rawPoints.sort((a, b) => a.t - b.t);

  // Drop jitter: keep clicks, the first/last point, and moves exceeding threshold
  const waypoints: CursorWaypoint[] = [];

  for (let i = 0; i < rawPoints.length; i += 1) {
    const cur = rawPoints[i];

    if (cur === undefined) continue;

    const prev = waypoints.at(-1);

    if (prev === undefined) {
      waypoints.push(
        cur.click
          ? { t: cur.t, x: cur.x, y: cur.y, click: true }
          : { t: cur.t, x: cur.x, y: cur.y },
      );
      continue;
    }

    const dx = cur.x - (prev.x ?? 0);
    const dy = cur.y - (prev.y ?? 0);
    const dist = Math.hypot(dx, dy);
    const dt = cur.t - prev.t;

    if (cur.click) {
      if (dt < 0.03 && prev.click !== true) {
        waypoints[waypoints.length - 1] = {
          t: cur.t,
          x: cur.x,
          y: cur.y,
          click: true,
        };
      } else {
        waypoints.push({ t: cur.t, x: cur.x, y: cur.y, click: true });
      }

      continue;
    }

    const isLast = i === rawPoints.length - 1;

    if ((dist >= minMovePx && dt >= minMoveInterval) || (isLast && dist >= 2)) {
      waypoints.push({ t: cur.t, x: cur.x, y: cur.y });
    }
  }

  const keyHold = options.keyHoldSeconds ?? 0.9;

  const rawKeys: { readonly t: number; readonly keys: readonly string[] }[] =
    [];

  for (const ev of options.events) {
    if (ev.type !== "key" || !ev.pressed) continue;

    const cutT = remapTime(ev.t, options.segments);

    if (cutT === undefined) continue;

    rawKeys.push({ t: round3(cutT), keys: [...(ev.modifiers ?? []), ev.key] });
  }

  rawKeys.sort((a, b) => a.t - b.t);

  const dedupedKeys: {
    readonly t: number;
    readonly keys: readonly string[];
  }[] = [];

  for (const cur of rawKeys) {
    const prev = dedupedKeys.at(-1);

    if (
      prev !== undefined &&
      cur.t - prev.t < 0.15 &&
      prev.keys.join("+") === cur.keys.join("+")
    ) {
      continue;
    }

    dedupedKeys.push(cur);
  }

  const keyCues: PerformKeyCue[] = [];

  for (let i = 0; i < dedupedKeys.length; i += 1) {
    const cur = dedupedKeys[i];

    if (cur === undefined) continue;

    const next = dedupedKeys[i + 1];

    const maxEnd =
      next !== undefined
        ? Math.max(cur.t + 0.15, next.t - 0.05)
        : options.cutDuration;

    const end = round3(
      Math.min(options.cutDuration, Math.min(cur.t + keyHold, maxEnd)),
    );

    if (end > cur.t) {
      keyCues.push({ start: cur.t, end, keys: cur.keys });
    }
  }

  const stepEvents = options.events
    .filter((ev) => ev.type === "step")
    .toSorted((a, b) => a.t - b.t);

  const captionCues: PerformCaptionCue[] = [];
  const keyframes: VideoKeyframe[] = [];

  if (stepEvents.length > 0) {
    for (let i = 0; i < stepEvents.length; i += 1) {
      const step = stepEvents[i];

      if (step === undefined) continue;

      const start =
        i === 0
          ? 0
          : (remapStepTime(step.t, options.segments) ?? options.cutDuration);

      const nextStep = stepEvents[i + 1];

      const end =
        nextStep !== undefined
          ? (remapStepTime(nextStep.t, options.segments) ?? options.cutDuration)
          : options.cutDuration;

      const clampedStart = round3(
        Math.max(0, Math.min(start, options.cutDuration)),
      );

      const clampedEnd = round3(
        Math.max(clampedStart, Math.min(end, options.cutDuration)),
      );

      if (clampedEnd - clampedStart >= 0.1) {
        // The shot list's words over the ones logged during the take, so a
        // re-cut with an edited list takes them
        const planned = options.shotList.steps[step.index];

        captionCues.push({
          start: clampedStart,
          end: clampedEnd,
          text:
            planned?.caption || planned?.prompt || step.caption || step.prompt,
        });

        keyframes.push({
          time: round3(clampedStart + (clampedEnd - clampedStart) * 0.5),
          label: planned?.label || step.label || `step-${step.index + 1}`,
        });
      }
    }
  } else if (options.shotList.steps.length > 0 && options.cutDuration > 0) {
    const slice = options.cutDuration / options.shotList.steps.length;

    options.shotList.steps.forEach((step, index) => {
      const start = round3(index * slice);

      const end = round3(
        index === options.shotList.steps.length - 1
          ? options.cutDuration
          : (index + 1) * slice,
      );

      captionCues.push({
        start,
        end,
        text: step.caption ?? step.prompt,
      });

      keyframes.push({
        time: round3(start + (end - start) * 0.5),
        label: step.label ?? `step-${index + 1}`,
      });
    });
  }

  return {
    waypoints,
    keyCues,
    captionCues,
    keyframes,
  } satisfies MappedPerformEvents;
};

const escapeHtmlAttr = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("'", "&#39;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const escapeHtmlText = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

/**
 * Scaffolds a Groundwork video `page.html` wiring `cut.mp4`, cursor waypoints,
 * key cues and draft caption cues into `<gw-video-stage>`.
 */
export const buildPerformPageHtml = (options: {
  readonly title: string;
  readonly kind: PerformKind;
  readonly theme: string;
  readonly mode: VideoMode;
  readonly size: VideoSize;
  readonly duration: number;
  readonly clipSrc: string;
  readonly frameInset?: number | undefined;
  readonly waypoints: readonly CursorWaypoint[];
  readonly keyCues: readonly PerformKeyCue[];
  readonly captionCues: readonly PerformCaptionCue[];
  readonly keyframes: readonly VideoKeyframe[];
}): string => {
  const framed = options.kind === "release";
  const inset = options.frameInset ?? 40;
  const durationStr = round3(Math.max(0.1, options.duration)).toString();

  const keyframesAttr =
    options.keyframes.length > 0
      ? `\n      keyframes='${escapeHtmlAttr(JSON.stringify(options.keyframes))}'`
      : "";

  const cursorBlock =
    options.waypoints.length > 0
      ? `\n      <gw-video-cursor\n        size="48"\n        waypoints='${escapeHtmlAttr(JSON.stringify(options.waypoints))}'\n      ></gw-video-cursor>`
      : "";

  // Place keys top-right so they never collide with bottom captions
  const keysBlock =
    options.keyCues.length > 0
      ? `\n      <gw-video-keys\n        position="top-right"\n        cues='${escapeHtmlAttr(JSON.stringify(options.keyCues))}'\n      ></gw-video-keys>`
      : "";

  const captionBlock =
    options.captionCues.length > 0
      ? `\n      <gw-video-caption\n        cues='${escapeHtmlAttr(JSON.stringify(options.captionCues))}'\n      ></gw-video-caption>`
      : "";

  return `<!doctype html>
<!--
  Generated by \`groundwork-pages video perform\`.
  Edit captions, cursor waypoints or key cues as needed, inspect the contact
  sheet with \`video check\`, then encode with \`video render\`.
-->
<html lang="en" data-gw-theme="${escapeHtmlAttr(options.theme)}" data-gw-mode="${escapeHtmlAttr(options.mode)}">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtmlText(options.title)}</title>
    <style>
      gw-video-stage {
        --gw-video-padding: 0px;
      }

      gw-video-clip {
        width: 100%;
        height: 100%;${framed ? `\n        --gw-video-frame-inset: ${inset}px;` : ""}
      }
    </style>
  </head>
  <body>
    <gw-video-stage
      width="${options.size.width}"
      height="${options.size.height}"
      duration="${durationStr}"
      theme="${escapeHtmlAttr(options.theme)}"
      mode="${escapeHtmlAttr(options.mode)}"
      font-scale="1.3"${keyframesAttr}
    >
      <gw-video-clip src="${escapeHtmlAttr(options.clipSrc)}"${framed ? " frame" : ""}></gw-video-clip>${cursorBlock}${keysBlock}${captionBlock}
    </gw-video-stage>
  </body>
</html>
`;
};
