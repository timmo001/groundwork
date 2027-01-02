/** What the demo file refuses, and that it says which field and step. */
import { describe, expect, test } from "bun:test";
import type { Schema } from "effect";

import { parseDemo } from "./demo-file.ts";
import { parseMarks, performMarks, planRecording } from "./demo-marks.ts";

const file = (steps: string, outer = "") => `
title: Bakery
source: web
site:
  dir: dist
${outer}
steps:
${steps}
`;

const one = `
  - id: open
    do:
      - press: text=Open
`;

const terminal = (step: string) =>
  `title: Tool\nsource: terminal\nsteps:\n  - id: a\n${step}\n`;

describe("parseDemo", () => {
  test("names the field and the step", () => {
    const wrong = [
      [file(one, "colour: red"), /colour/],
      [file(`  - id: open\n    do: []\n    hold: long`), /step "open".*hold/s],
      [
        file(`  - id: open\n    do:\n      - clik: a`),
        /step "open", do 1.*clik/,
      ],
      [
        file(`  - id: open\n    do:\n      - type: { in: a }`),
        /step "open", do 1, type.*text/s,
      ],
      [file(`  - id: open\n    view: phone\n    do: []`), /step "open": view/],
      [file(one, "poster: gone"), /poster/],
      [file(one).replace("web", "manual"), /"manual" isn't there/],
      [
        file(one).replace("web", "terminal"),
        /site: that's only for a web demo/,
      ],
      [file(one, "terminal: {}"), /terminal: that's only for a terminal demo/],
      [terminal("    view: wide\n    do: []"), /step "a": view: .*web demo/],
      [
        terminal("    do:\n      - press: a"),
        /step "a", do 1, press: .*web demo/,
      ],
      [
        terminal("    do:\n      - { run: a, untill: b }"),
        /step "a", do 1, run.*untill/s,
      ],
      [terminal("    do:\n      - keys: [F1]"), /step "a", do 1, keys.*"F1"/],
    ] as const;

    for (const [text, said] of wrong) {
      expect(() => parseDemo(text)).toThrow(said);
    }
  });

  test("keeps the view and caption of the step before", () => {
    const demo = parseDemo(
      file(
        `  - id: a\n    view: phone\n    caption: First\n    do: []\n  - id: b\n    do: []`,
        "views:\n  wide: { viewport: 1280x800 }\n  phone: { viewport: 390x780 }",
      ),
    );

    expect(demo).toMatchObject({
      steps: [{}, { view: "phone", caption: "First" }],
    });
  });
});

const recording = (step = "", from = "make: make.sh") =>
  `title: Bakery\nsource: recording\nrecording: { ${from} }\nsteps:\n  - id: a\n${step}\n  - id: b\n`;

const footage = (step = "") => {
  const demo = parseDemo(recording(step));

  if (demo.source !== "recording") throw new Error("not a recording");

  return demo.steps;
};

/** Ten seconds of footage at half size. */
const clip = { frames: 300, width: 800, height: 600, scale: 0.5 };

const plan = (marks: Schema.Json, step = "") =>
  planRecording(
    footage(step),
    parseMarks(JSON.stringify(Object.assign({ version: 1 }, marks))),
    clip,
  );

const a = { id: "a", start: 1, end: 3 };
const b = { id: "b", start: 6, end: 9 };

describe("a recording demo", () => {
  test("names the field and the step", () => {
    const wrong = [
      [recording("    do: []"), /step "a": do: .*id, caption and hold/],
      [recording("    view: wide"), /step "a": view: /],
      [recording("", "make: a, take: b"), /exactly one of make.*not both/],
      [recording("", ""), /exactly one of make/],
      [recording("", "script: a"), /script/],
      [`${recording()}url: /\n`, /url: that's only for a web demo/],
      [
        file(one, "recording: {}"),
        /recording: that's only for a recording demo/,
      ],
    ] as const;

    for (const [text, said] of wrong) {
      expect(() => parseDemo(text)).toThrow(said);
    }
  });

  test("refuses marks that don't fit the steps or the clip", () => {
    const wrong = [
      [{ steps: [a] }, /step "b": it has no mark/],
      [
        { steps: [a, b, { ...b, id: "c" }] },
        /step "c": .*no step with this id/,
      ],
      [{ steps: [a, a, b] }, /step "a": it's marked twice/],
      [{ steps: [b, a] }, /step "b": it's out of order/],
      [{ steps: [{ ...a, end: 7 }, b] }, /step "b": .*before step "a" ends/],
      [{ steps: [a, { ...b, end: 11 }] }, /step "b": .*after the clip/],
      [{ steps: [a, { ...b, end: 6 }] }, /step "b": .*isn't after its start/],
      [{ steps: [a, { ...b, end: "late" }] }, /step "b".*end/s],
      [
        { steps: [a, b], cuts: [{ start: 5, end: 9.5 }] },
        /step "b": all of it is inside a cut/,
      ],
      [
        { steps: [a, b], clicks: [{ t: 2, x: 900, y: 0 }] },
        /clicks 1: .*outside the clip's 800x600/,
      ],
    ] as const;

    for (const [marks, said] of wrong) {
      expect(() => plan(marks)).toThrow(said);
    }
  });

  test("moves every time back over a cut, and on over a hold", () => {
    const made = plan(
      {
        steps: [a, b],
        keys: [
          { t: 4.5, key: "Escape" },
          { t: 7, key: "Enter" },
        ],
        clicks: [{ t: 2, x: 100, y: 40 }],
        cuts: [{ start: 4, end: 5 }],
      },
      "    hold: 2",
    );

    // A second out and two held on step a, so b is a second later.
    expect(made.frames).toBe(330);
    expect(made.steps).toMatchObject([
      { start: 1, end: 5, presses: [{ t: 2, x: 50, y: 20 }], keys: [] },
      { start: 7, end: 10, presses: [], keys: [{ t: 8, key: "Enter" }] },
    ]);
    // A click needs no pointer.
    expect(made.pointer).toEqual([]);
  });

  test("reads a video perform take's events as marks", () => {
    const at = { x: 110, y: 60 };

    const marks = performMarks(
      footage(),
      [
        { type: "step", t: 0, index: 0, prompt: "", caption: "" },
        { type: "click", t: 2, button: "left", pressed: true, ...at },
        { type: "key", t: 3, key: "K", pressed: true, modifiers: ["Ctrl"] },
        { type: "step", t: 5, index: 1, prompt: "", caption: "" },
      ],
      { x: 10, y: 10, width: 400, height: 300 },
      { duration: 10, width: 800, height: 600 },
    );

    expect(marks).toMatchObject({
      steps: [
        { id: "a", start: 0, end: 5 },
        { id: "b", start: 5, end: 10 },
      ],
      clicks: [{ t: 2, x: 200, y: 100 }],
      keys: [{ t: 3, key: "Ctrl+K" }],
    });
  });
});
