/** What the demo file refuses, and that it says which field and step. */
import { describe, expect, test } from "bun:test";

import { parseDemo } from "./demo-file.ts";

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
