/**
 * Unit tests for `video perform`: privacy filtering, evdev `input_event`
 * decoding, shot lists and the take it leaves.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import {
  formatEventsJsonl,
  parseEventsJsonl,
  parseTakeMetaText,
  type PerformEvent,
} from "./take.ts";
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
import { parseShotListText } from "./video-perform-types.ts";
import { demoSteps } from "./video-perform.ts";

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

describe("shot lists and takes", () => {
  test("parses a YAML shot list, even with keys an older version read", () => {
    const yaml = `
title: Theme switcher
kind: release
fps: 30
steps:
  - prompt: Open theme picker
    caption: Open the theme picker
  - prompt: Pick Glazing Dark
`;

    const list = parseShotListText(yaml, "shots.yaml");

    expect(list.fps).toBe(30);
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

  test("reads a take.json an older version wrote", () => {
    const captureRect = { x: 0, y: 0, width: 1920, height: 1080 };

    const take = parseTakeMetaText(
      JSON.stringify({
        title: "Theme switcher",
        kind: "technical",
        theme: "glazing",
        mode: "dark",
        fps: 60,
        size: "1920x1080",
        monitor: { name: "DP-1", reserved: [0, 0, 0, 26] },
        captureRect,
        rawDuration: 12.5,
        hasAudio: false,
        keyLogMode: "shortcuts",
        shotList: { steps: [{ prompt: "Open the theme picker" }] },
      }),
    );

    expect(take).toEqual({ captureRect, keyLogMode: "shortcuts" });
  });

  test("says how to make a demo of a take", () => {
    const text = demoSteps(
      "/repo/docs/demos/theme-take",
      [
        {
          type: "step",
          t: 0,
          index: 0,
          prompt: "Open the picker",
          caption: 'Open the "theme" picker',
        },
      ],
      "/repo",
    );

    expect(text).toContain("groundwork-pages demo new <name> recording");
    expect(text).toContain(`take: "docs/demos/theme-take"`);
    expect(text).toContain(`caption: "Open the \\"theme\\" picker"`);
  });
});
