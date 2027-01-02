/**
 * Moving a recording's times onto a clip with parts of it taken out, for
 * `demo` and for `video perform`.
 *
 * @module
 */

/** One kept interval mapping source video seconds onto cut video seconds. */
export interface KeptSegment {
  readonly sourceStart: number;
  readonly sourceEnd: number;
  readonly cutStart: number;
  readonly cutEnd: number;
  readonly speed: number;
}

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
