/**
 * The checks on a demo's project that Bloodshot doesn't make.
 */
import { describe, expect, test } from "bun:test";

import type { Card } from "./demo-cards.ts";
import { checkProject } from "./demo-check.ts";
import type { Built, Clip, Role } from "./demo-project.ts";

const clip = (
  id: string,
  rect: NonNullable<Clip["rect"]>,
  more: Partial<Clip> = {},
): Clip => ({
  id,
  src: id,
  track: 1,
  at: 0,
  in: 0,
  duration: 30,
  rect,
  ...more,
});

const built = (
  clips: readonly [Clip, Role][],
  textSizes: readonly [string, number][] = [],
): Built => ({
  project: {
    version: 1,
    size: [1920, 1080],
    rate: "30",
    media: {},
    clips: clips.map(([each]) => each),
    markers: {},
  },
  roles: new Map(clips.map(([each, role]) => [each.id, role])),
  textSizes: new Map(textSizes),
  captions: [],
  ends: new Map(),
});

const card = (cut: readonly string[]): Card => ({
  id: "caption.one",
  file: "caption.one.png",
  width: 100,
  height: 40,
  textSize: 46,
  cut,
});

describe("checkProject", () => {
  test("passes a caption below the highlight", () => {
    const report = checkProject(
      built([
        [clip("caption", [100, 940, 400, 80]), "caption"],
        [clip("ring", [100, 100, 80, 80]), "highlight"],
      ]),
      [card([])],
    );

    expect(report).toEqual({ problems: [], warnings: [] });
  });

  test("names a clip its movement takes off the picture", () => {
    const moving = clip("pointer", [1800, 100, 56, 56], {
      transform: {
        tx: [
          { at: 0, value: 0 },
          { at: 10, value: 200 },
        ],
      },
    });

    expect(checkProject(built([[moving, "pointer"]]), []).problems).toEqual([
      "pointer: leaves the picture (1800,100 to 2056,156)",
    ]);
  });

  test("names words on a highlight only while both show", () => {
    const caption = clip("caption", [100, 940, 400, 80]);
    const ring = clip("ring", [120, 960, 80, 80]);
    const after = clip("ring", [120, 960, 80, 80], { at: 30 });

    expect(
      checkProject(
        built([
          [caption, "caption"],
          [ring, "highlight"],
        ]),
        [],
      ).problems,
    ).toEqual(["caption and ring are on top of each other"]);
    expect(
      checkProject(
        built([
          [caption, "caption"],
          [after, "highlight"],
        ]),
        [],
      ).problems,
    ).toEqual([]);
  });

  test("names cut and small text, and warns about length", () => {
    const report = checkProject(
      built(
        [[clip("long", [0, 0, 100, 100], { duration: 3630 }), "other"]],
        [["long", 12]],
      ),
      [card(["Drag the li"])],
    );

    expect(report).toEqual({
      problems: [
        'step "one": its caption: "Drag the li" doesn\'t fit',
        "long: 12px text, under 18px",
      ],
      warnings: ["121 s is over 120 s"],
    });
  });
});
