/**
 * Unit tests for `video perform` timeline parsing, event time remapping,
 * pointer jitter reduction, key chord grouping, privacy filtering and evdev
 * `input_event` decoding.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import {
  EV_KEY,
  INPUT_EVENT_SIZE,
  evdevKeyName,
  hasCapabilityBit,
  evdevModifierName,
  isSensitiveWindow,
  parseInputEvent,
  shouldLogKeyPress,
} from "./video-perform-evdev.ts";
import {
  buildPerformPageHtml,
  computeClipBox,
  computeMotionRegion,
  mapEventsToStage,
  parseAutoEditorTimeline,
  remapStepTime,
  remapTime,
} from "./video-perform-timeline.ts";
import {
  formatEventsJsonl,
  parseAutoEditorTimelineText,
  parseEventsJsonl,
  parseShotListText,
  type MonitorInfo,
  type PerformEvent,
  type ShotList,
} from "./video-perform-types.ts";

describe("parseAutoEditorTimeline", () => {
  test("parses auto-editor v3 clips with cuts and speed effects", () => {
    const timeline = parseAutoEditorTimelineText(
      JSON.stringify({
        version: "3",
        timebase: "60/1",
        v: [
          [
            { src: "raw.mp4", start: 0, dur: 120, offset: 60, stream: 0 },
            {
              src: "raw.mp4",
              start: 120,
              dur: 60,
              offset: 360,
              stream: 0,
              effects: ["speed:2"],
            },
          ],
        ],
      }),
    );

    const segments = parseAutoEditorTimeline(timeline);

    expect(segments).toEqual([
      { sourceStart: 1, sourceEnd: 3, cutStart: 0, cutEnd: 2, speed: 1 },
      { sourceStart: 6, sourceEnd: 8, cutStart: 2, cutEnd: 3, speed: 2 },
    ]);
  });

  test("parses auto-editor v1 chunks and skips cut chunks", () => {
    const timeline = parseAutoEditorTimelineText(
      JSON.stringify({
        version: "1",
        timebase: "30/1",
        chunks: [
          [0, 30, 99999],
          [30, 90, 1],
          [90, 150, 99999],
          [150, 210, 1],
        ],
      }),
    );

    const segments = parseAutoEditorTimeline(timeline);

    expect(segments).toEqual([
      { sourceStart: 1, sourceEnd: 3, cutStart: 0, cutEnd: 2, speed: 1 },
      { sourceStart: 5, sourceEnd: 7, cutStart: 2, cutEnd: 4, speed: 1 },
    ]);
  });
});

describe("remapTime and remapStepTime", () => {
  const segments = [
    { sourceStart: 1, sourceEnd: 3, cutStart: 0, cutEnd: 2, speed: 1 },
    { sourceStart: 6, sourceEnd: 9, cutStart: 2, cutEnd: 5, speed: 1 },
  ];

  test("maps source timestamps inside kept segments and drops cut-out pauses", () => {
    expect(remapTime(0.5, segments)).toBeUndefined();
    expect(remapTime(1.5, segments)).toBeCloseTo(0.5, 5);
    expect(remapTime(4.5, segments)).toBeUndefined();
    expect(remapTime(7.25, segments)).toBeCloseTo(3.25, 5);
  });

  test("snaps step boundaries in pauses to the start of the next kept segment", () => {
    expect(remapStepTime(0.2, segments)).toBe(0);
    expect(remapStepTime(4.5, segments)).toBe(2);
    expect(remapStepTime(12, segments)).toBe(5);
  });
});

describe("computeMotionRegion", () => {
  test("excludes Hyprland's reserved bottom bar from motion analysis", () => {
    const monitor: MonitorInfo = {
      name: "eDP-1",
      x: 0,
      y: 0,
      width: 2880,
      height: 1800,
      scale: 2,
      transform: 0,
      reserved: [0, 0, 0, 24],
      focused: true,
    };

    const region = computeMotionRegion(monitor, {
      x: 0,
      y: 0,
      width: 1440,
      height: 900,
    });

    expect(region.x).toBe(0);
    expect(region.y).toBe(0);
    expect(region.w).toBe(1);
    expect(region.h).toBeCloseTo(876 / 900, 3);
  });
});

describe("mapEventsToStage", () => {
  const shotList: ShotList = {
    title: "Save settings",
    steps: [
      { prompt: "Click Save", caption: "Click Save", label: "save" },
      { prompt: "Press Ctrl+S", caption: "Ctrl+S saves", label: "shortcut" },
    ],
  };

  const segments = [
    { sourceStart: 1, sourceEnd: 4, cutStart: 0, cutEnd: 3, speed: 1 },
    { sourceStart: 7, sourceEnd: 10, cutStart: 3, cutEnd: 6, speed: 1 },
  ];

  test("drops pointer jitter, keeps clicks, groups chords and maps framed coords", () => {
    const events: readonly PerformEvent[] = [
      {
        type: "step",
        t: 0.5,
        index: 0,
        prompt: "Click Save",
        caption: "Click Save",
        label: "save",
      },
      { type: "pointer", t: 0.5, x: 100, y: 100 },
      { type: "pointer", t: 1.2, x: 100, y: 100 },
      { type: "pointer", t: 1.23, x: 101, y: 101 },
      { type: "pointer", t: 1.26, x: 102, y: 100 },
      { type: "pointer", t: 2.0, x: 500, y: 300 },
      {
        type: "click",
        t: 2.01,
        button: "left",
        pressed: true,
        x: 500,
        y: 300,
      },
      {
        type: "step",
        t: 5.0,
        index: 1,
        prompt: "Press Ctrl+S",
        caption: "Ctrl+S saves",
        label: "shortcut",
      },
      { type: "key", t: 7.5, key: "S", pressed: true, modifiers: ["Ctrl"] },
      { type: "key", t: 7.55, key: "S", pressed: true, modifiers: ["Ctrl"] },
      { type: "key", t: 8.0, key: "Enter", pressed: true },
    ];

    const mapped = mapEventsToStage({
      events,
      segments,
      captureRect: { x: 0, y: 0, width: 1000, height: 500 },
      stageSize: { width: 1920, height: 1080 },
      videoSize: { width: 2000, height: 1000 },
      frame: true,
      frameInset: 40,
      shotList,
      cutDuration: 6,
    });

    expect(mapped.waypoints).toHaveLength(2);
    expect(mapped.waypoints[1]?.click).toBe(true);

    const box = computeClipBox({
      stageSize: { width: 1920, height: 1080 },
      videoSize: { width: 2000, height: 1000 },
      frame: true,
      frameInset: 40,
    });

    expect(mapped.waypoints[1]?.x).toBeCloseTo(box.left + 0.5 * box.width, 0);
    expect(mapped.waypoints[1]?.y).toBeCloseTo(box.top + 0.6 * box.height, 0);

    expect(mapped.keyCues).toEqual([
      { start: 3.5, end: 3.95, keys: ["Ctrl", "S"] },
      { start: 4, end: 4.9, keys: ["Enter"] },
    ]);

    expect(mapped.captionCues).toEqual([
      { start: 0, end: 3, text: "Click Save" },
      { start: 3, end: 6, text: "Ctrl+S saves" },
    ]);
    expect(mapped.keyframes).toEqual([
      { time: 1.5, label: "save" },
      { time: 4.5, label: "shortcut" },
    ]);

    const html = buildPerformPageHtml({
      title: "Save settings",
      kind: "release",
      theme: "glazing",
      mode: "dark",
      size: { width: 1920, height: 1080 },
      duration: 6,
      clipSrc: "cut.mp4",
      waypoints: mapped.waypoints,
      keyCues: mapped.keyCues,
      captionCues: mapped.captionCues,
      keyframes: mapped.keyframes,
    });

    expect(html).toContain(
      '<gw-video-clip src="cut.mp4" frame></gw-video-clip>',
    );
    expect(html).toContain('position="top-right"');
  });

  test("a re-cut takes an edited shot list's words over the logged ones", () => {
    const mapped = mapEventsToStage({
      events: [
        {
          type: "step",
          t: 0.5,
          index: 0,
          prompt: "Click Save",
          caption: "Click Save",
          label: "save",
        },
      ],
      segments,
      captureRect: { x: 0, y: 0, width: 1000, height: 500 },
      stageSize: { width: 1920, height: 1080 },
      videoSize: { width: 2000, height: 1000 },
      frame: false,
      shotList: {
        steps: [{ prompt: "Click Save", caption: "Saves at once", label: "a" }],
      },
      cutDuration: 6,
    });

    expect(mapped.captionCues.map((cue) => cue.text)).toEqual([
      "Saves at once",
    ]);
    expect(mapped.keyframes.map((frame) => frame.label)).toEqual(["a"]);
  });
});

describe("evdev decoding and privacy filtering", () => {
  test("decodes a 24-byte 64-bit Linux input_event struct", () => {
    const buf = new Uint8Array(INPUT_EVENT_SIZE);
    const view = new DataView(buf.buffer);

    view.setBigInt64(0, 1700000000n, true);
    view.setBigInt64(8, 123456n, true);
    view.setUint16(16, EV_KEY, true);
    view.setUint16(18, 31, true);
    view.setInt32(20, 1, true);

    const ev = parseInputEvent(buf, 0);

    expect(ev).toEqual({
      sec: 1700000000,
      usec: 123456,
      type: EV_KEY,
      code: 31,
      value: 1,
    });
    expect(evdevKeyName(31)).toBe("S");
  });

  test("shortcuts mode drops plain typing and keeps chords and action keys", () => {
    expect(
      shouldLogKeyPress({
        code: 31,
        activeModifiers: new Set(),
        mode: "shortcuts",
        sensitiveWindow: false,
      }),
    ).toBe(false);

    expect(
      shouldLogKeyPress({
        code: 31,
        activeModifiers: new Set(["Shift"]),
        mode: "shortcuts",
        sensitiveWindow: false,
      }),
    ).toBe(false);

    expect(
      shouldLogKeyPress({
        code: 31,
        activeModifiers: new Set(["Ctrl"]),
        mode: "shortcuts",
        sensitiveWindow: false,
      }),
    ).toBe(true);

    // AltGr types characters, such as an @ in a password
    expect(evdevModifierName(100)).toBe("AltGr");
    expect(
      shouldLogKeyPress({
        code: 16,
        activeModifiers: new Set(["AltGr"]),
        mode: "shortcuts",
        sensitiveWindow: false,
      }),
    ).toBe(false);

    expect(
      shouldLogKeyPress({
        code: 28,
        activeModifiers: new Set(),
        mode: "shortcuts",
        sensitiveWindow: false,
      }),
    ).toBe(true);

    expect(
      shouldLogKeyPress({
        code: 31,
        activeModifiers: new Set(["Ctrl"]),
        mode: "all",
        sensitiveWindow: true,
      }),
    ).toBe(false);

    expect(
      isSensitiveWindow({ class: "1Password", title: "Unlock Vault" }),
    ).toBe(true);
    expect(isSensitiveWindow(undefined)).toBe(true);
    expect(
      isSensitiveWindow({ class: "chromium", title: "Groundwork Docs" }),
    ).toBe(false);
  });

  test("checks Linux sysfs capability bitmaps", () => {
    expect(hasCapabilityBit("120013", EV_KEY)).toBe(true);
    expect(hasCapabilityBit("1", EV_KEY)).toBe(false);
  });
});

describe("shot list and events JSONL round-trip", () => {
  test("parses YAML and JSON shot lists", () => {
    const yaml = `
title: Theme switcher
kind: release
steps:
  - prompt: Open theme picker
    caption: Open the theme picker
  - prompt: Pick Glazing Dark
`;

    const list = parseShotListText(yaml, "shots.yaml");

    expect(list.title).toBe("Theme switcher");
    expect(list.kind).toBe("release");
    expect(list.steps).toHaveLength(2);
  });

  test("round-trips events.jsonl", () => {
    const sample: readonly PerformEvent[] = [
      { type: "pointer", t: 0.1, x: 120, y: 240 },
      { type: "click", t: 0.5, button: "left", pressed: true, x: 120, y: 240 },
      { type: "scroll", t: 0.8, axis: "vertical", delta: -1 },
      { type: "key", t: 1.0, key: "K", pressed: true, modifiers: ["Ctrl"] },
    ];

    const parsed = parseEventsJsonl(formatEventsJsonl(sample));

    expect(parsed).toEqual(sample);
  });
});
