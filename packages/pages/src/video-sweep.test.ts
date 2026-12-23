/**
 * Unit tests for timing sweep math, axis validation, playhead fade-out,
 * cursor waypoint interpolation and stage size parsing.
 *
 * @module
 */
import { expect, test } from "bun:test";

import {
  axisTicks,
  formatAxisValue,
  formatSpeedLabel,
  interpolateWaypoints,
  isAxisValid,
  parseSize,
  playheadOpacity,
  recommendedSpeed,
  sweepDuration,
  sweepKeyframes,
  sweepValue,
} from "./video-sweep.ts";

test("isAxisValid accepts whole multiples and rejects uneven maxima", () => {
  expect(isAxisValid(1200, 200)).toBe(true);
  expect(isAxisValid(60, 15)).toBe(true);
  expect(isAxisValid(1.2, 0.3)).toBe(true);
  expect(isAxisValid(1100, 200)).toBe(false);
  expect(isAxisValid(0, 10)).toBe(false);
  expect(isAxisValid(60, 0)).toBe(false);
  expect(isAxisValid(-60, 15)).toBe(false);
});

test("axisTicks returns exact clean ticks from 0 to max", () => {
  expect(axisTicks(1200, 200)).toEqual([0, 200, 400, 600, 800, 1000, 1200]);
  expect(axisTicks(1.2, 0.3)).toEqual([0, 0.3, 0.6, 0.9, 1.2]);
  expect(axisTicks(1100, 200)).toEqual([]);
});

test("recommendedSpeed keeps sub-2s sweeps at 1:1 and scales longer ones", () => {
  expect(recommendedSpeed(1.2)).toBe(1);
  expect(recommendedSpeed(2)).toBe(1);
  expect(recommendedSpeed(60)).toBe(25);
  expect(formatSpeedLabel(1)).toBe("1:1");
  expect(formatSpeedLabel(20)).toBe("20x");
});

test("sweepValue advances linearly at constant speed and clamps at max", () => {
  expect(sweepValue(0, 0.5, 60, "s", 20)).toBe(0);
  expect(sweepValue(1.5, 0.5, 60, "s", 20)).toBe(20);
  expect(sweepValue(3.5, 0.5, 60, "s", 20)).toBe(60);
  expect(sweepValue(10, 0.5, 60, "s", 20)).toBe(60);
  expect(sweepValue(0.6, 0, 1200, "ms", 1)).toBe(600);
});

test("playheadOpacity fades out after sweep so it never crosses hold callouts", () => {
  const sweepSecs = sweepDuration(60, 20);

  expect(sweepSecs).toBe(3);
  expect(playheadOpacity(0.1, 0.5, sweepSecs, 0.2)).toBe(0);
  expect(playheadOpacity(0.5, 0.5, sweepSecs, 0.2)).toBe(1);
  expect(playheadOpacity(3.5, 0.5, sweepSecs, 0.2)).toBe(1);
  expect(playheadOpacity(3.6, 0.5, sweepSecs, 0.2)).toBeCloseTo(0.5, 5);
  expect(playheadOpacity(3.75, 0.5, sweepSecs, 0.2)).toBe(0);
});

test("sweepKeyframes produces mid-sweep and post-fade end-hold moments", () => {
  const frames = sweepKeyframes({
    start: 0.2,
    max: 40,
    unit: "s",
    speed: 20,
    fadeOut: 0.2,
    hold: 2,
    prefix: "Checks",
  });

  expect(frames).toEqual([
    { time: 1.2, label: "Checks mid-sweep" },
    { time: 3.4, label: "Checks end-hold" },
  ]);
});

test("interpolateWaypoints eases smoothly and flags clicks", () => {
  const waypoints = [
    { t: 1, x: 100, y: 200 },
    { t: 2, x: 500, y: 400, click: true },
  ];

  expect(interpolateWaypoints(waypoints, 0.5).visible).toBe(false);
  expect(interpolateWaypoints(waypoints, 1)).toEqual({
    x: 100,
    y: 200,
    pressed: false,
    visible: true,
  });

  const mid = interpolateWaypoints(waypoints, 1.5);

  expect(mid.x).toBeCloseTo(300, 5);
  expect(mid.y).toBeCloseTo(300, 5);
  expect(mid.pressed).toBe(false);

  const click = interpolateWaypoints(waypoints, 2.05);

  expect(click).toEqual({ x: 500, y: 400, pressed: true, visible: true });
  expect(interpolateWaypoints(waypoints, 2.5).pressed).toBe(false);
});

test("parseSize and formatAxisValue handle valid and invalid inputs", () => {
  expect(parseSize("1920x1080")).toEqual({ width: 1920, height: 1080 });
  expect(parseSize("1280X720")).toEqual({ width: 1280, height: 720 });
  expect(() => parseSize("1080p")).toThrow(/Invalid --size/u);
  expect(() => parseSize("32x32")).toThrow(/Invalid --size/u);
  expect(formatAxisValue(1200, "ms")).toBe("1,200 ms");
  expect(formatAxisValue(14.9, "s")).toBe("14.9 s");
  expect(formatAxisValue(60, "s")).toBe("60 s");
});

test("formatAxisValue labels a tick with the decimals its step needs", () => {
  const labels = (max: number, step: number, unit: "s" | "ms") =>
    axisTicks(max, step).map((tick) => formatAxisValue(tick, unit, step));

  expect(labels(1, 0.25, "s")).toEqual([
    "0 s",
    "0.25 s",
    "0.5 s",
    "0.75 s",
    "1 s",
  ]);
  expect(labels(0.6, 0.3, "s")).toEqual(["0 s", "0.3 s", "0.6 s"]);
  expect(labels(1, 0.5, "ms")).toEqual(["0 ms", "0.5 ms", "1 ms"]);
  expect(labels(2000, 1000, "ms")).toEqual(["0 ms", "1,000 ms", "2,000 ms"]);
});
