/**
 * Box math on a picture under `object-fit` and zoom, and that a box only goes
 * back on the same bytes.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";
import {
  boxBetween,
  boxRect,
  paintedRect,
  pointOnPicture,
  samePicture,
} from "./annotation-box.js";

const natural = { width: 400, height: 200 };

const content = { x: 10, y: 20, width: 200, height: 200 };

describe("boxes on a picture", () => {
  test("object-fit paints the picture where the box math expects", () => {
    expect(paintedRect(content, natural, "contain")).toEqual({
      x: 10,
      y: 70,
      width: 200,
      height: 100,
    });
    expect(paintedRect(content, natural, "cover")).toEqual({
      x: -90,
      y: 20,
      width: 400,
      height: 200,
    });
    expect(
      paintedRect(content, natural, "contain", "0% calc(100% - 10px)"),
    ).toEqual({ x: 10, y: 110, width: 200, height: 100 });
  });

  test("a box stays on the same part of the picture at any zoom", () => {
    const box = boxBetween({ x: 0.75, y: 0.5 }, { x: 0.25, y: 0.25 });
    const zoomed = { x: -300, y: -150, width: 800, height: 400 };
    const drawn = boxRect(zoomed, box);

    expect(
      boxBetween(
        pointOnPicture(zoomed, drawn.x, drawn.y),
        pointOnPicture(zoomed, drawn.x + drawn.width, drawn.y + drawn.height),
      ),
    ).toEqual({ x: 0.25, y: 0.25, width: 0.5, height: 0.25 });
    expect(pointOnPicture(zoomed, -1000, 1000)).toEqual({ x: 0, y: 1 });
  });

  test("only the same bytes place a box", () => {
    const marked = { name: "a.png", hash: "sha256:1", width: 4, height: 2 };

    expect(samePicture(marked, { ...marked, name: "b.png" })).toBe(true);
    expect(samePicture(marked, { ...marked, hash: "sha256:2" })).toBe(false);
  });
});
