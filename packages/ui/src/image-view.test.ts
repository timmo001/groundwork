/**
 * Tests how a picture sizes to a window and steps through several: whole it
 * never exceeds its own size or the window, actual size is one picture pixel
 * to a CSS pixel, the arrows mirror in a right-to-left page and the ends stop.
 *
 * @module
 */
/// <reference types="bun" />
import { expect, test } from "bun:test";
import {
  actualLevel,
  canActualSize,
  dataUrlBlob,
  dataUrlTab,
  downloadName,
  fitImage,
  stepIndex,
  stepOfKey,
  stepOfSwipe,
  zoomAround,
} from "./image-view.js";
import { picturePlace, wholePicture } from "./picture-zoom.js";

test("a picture bigger than the window fits it, and keeps its shape", () => {
  expect(
    fitImage({ width: 3000, height: 1500 }, { width: 1400, height: 900 }),
  ).toEqual({ width: 1400, height: 700 });
  expect(
    fitImage({ width: 1000, height: 3000 }, { width: 1400, height: 900 }),
  ).toEqual({ width: 300, height: 900 });
});

test("a smaller picture is never made bigger", () => {
  expect(
    fitImage({ width: 400, height: 300 }, { width: 2560, height: 1300 }),
  ).toEqual({ width: 400, height: 300 });
});

test("a picture of no known size takes the window's", () => {
  expect(
    fitImage({ width: 0, height: 0 }, { width: 800, height: 600 }),
  ).toEqual({
    width: 800,
    height: 600,
  });
});

test("actual size is the zoom that shows one picture pixel per CSS pixel", () => {
  const natural = { width: 3000, height: 1500 };
  const surface = { width: 1400, height: 900 };
  const fitted = fitImage(natural, surface);
  const level = actualLevel(natural, fitted);

  expect(level).toBeCloseTo(3000 / 1400);
  expect(fitted.width * level).toBeCloseTo(3000);
  expect(fitted.height * level).toBeCloseTo(1500);

  // As zoomPicture lays it out: whole is level 1, and it can pan at actual
  const place = picturePlace({ level, pan: { x: 0, y: 0 } }, surface, fitted);

  expect(place.scale).toBe(level);
  expect(place.reachX).toBeGreaterThan(0);
});

test("a picture that already fits has no actual size to switch to", () => {
  const natural = { width: 400, height: 300 };
  const fitted = fitImage(natural, { width: 1400, height: 900 });

  expect(actualLevel(natural, fitted)).toBe(1);
  expect(canActualSize(natural, fitted)).toBe(false);
  expect(
    canActualSize({ width: 3000, height: 1500 }, { width: 1400, height: 700 }),
  ).toBe(true);
});

test("switching to actual size keeps the point pressed where it is", () => {
  const at = { x: 0.25, y: -0.1 };
  const zoomed = zoomAround(wholePicture, 1, 2.5, at);

  // The point under the pointer sits at at.x from the middle before and after:
  // its place on the picture, from the picture's middle, is (at - pan) / scale
  expect((at.x - zoomed.pan.x) / 2.5).toBeCloseTo(at.x - wholePicture.pan.x);
  expect((at.y - zoomed.pan.y) / 2.5).toBeCloseTo(at.y - wholePicture.pan.y);
  expect(zoomed.level).toBe(2.5);
});

test("the level isn't held to 800%, so a huge picture still reaches actual size", () => {
  expect(zoomAround(wholePicture, 1, 12, { x: 0, y: 0 }).level).toBe(12);
});

test("stepping stops at both ends", () => {
  expect(stepIndex(0, -1, 5)).toBeUndefined();
  expect(stepIndex(4, 1, 5)).toBeUndefined();
  expect(stepIndex(2, 1, 5)).toBe(3);
  expect(stepIndex(2, -1, 5)).toBe(1);
  expect(stepIndex(0, 1, 1)).toBeUndefined();
});

test("Left goes back and Right goes on, the other way round in a right-to-left page", () => {
  expect(stepOfKey("ArrowLeft", false)).toBe(-1);
  expect(stepOfKey("ArrowRight", false)).toBe(1);
  expect(stepOfKey("ArrowLeft", true)).toBe(1);
  expect(stepOfKey("ArrowRight", true)).toBe(-1);
  expect(stepOfKey("ArrowUp", false)).toBeUndefined();
});

test("a swipe left brings the next picture in, and mirrors in a right-to-left page", () => {
  expect(stepOfSwipe("left", false)).toBe(1);
  expect(stepOfSwipe("right", false)).toBe(-1);
  expect(stepOfSwipe("left", true)).toBe(-1);
  expect(stepOfSwipe("right", true)).toBe(1);
  expect(stepOfSwipe("down", false)).toBeUndefined();
});

test("a data address becomes a blob of its type", async () => {
  const base64 = dataUrlBlob("data:image/png;base64,iVBORw0KGgo=");

  expect(base64?.type).toBe("image/png");
  expect(base64?.size).toBe(8);

  const svg = dataUrlBlob(
    "data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%2F%3E",
  );

  expect(svg?.type).toBe("image/svg+xml");
  expect(await svg?.text()).toBe("<svg xmlns='http://www.w3.org/2000/svg'/>");
  expect(dataUrlBlob("https://example.com/a.png")).toBeUndefined();
});

test("a data address that could run a script opens in a tab as an image", async () => {
  expect(dataUrlTab("data:image/png;base64,iVBORw0KGgo=")?.type).toBe(
    "image/png",
  );
  expect(dataUrlTab("https://example.com/a.png")).toBeUndefined();

  for (const type of ["image/svg+xml", "IMAGE/SVG+XML", " text/html", ""]) {
    const tab = dataUrlTab(`data:${type},<svg onload="a&b">`);

    expect(tab?.type).toStartWith("text/html");
    expect(await tab?.text()).toBe(
      `<!doctype html><img src="data:${type},<svg onload=&quot;a&amp;b&quot;>" alt="">`,
    );
  }
});

test("a download is named for the picture, with its type's extension if it has none", () => {
  expect(
    downloadName("Settings page", "data:image/png;base64,AA==", "image/png"),
  ).toBe("Settings page.png");
  expect(downloadName("shot.webp", "https://x.test/a", "image/png")).toBe(
    "shot.webp",
  );
  expect(downloadName(undefined, "https://x.test/a/b%20c.jpg", "")).toBe(
    "b c.jpg",
  );
  expect(downloadName(undefined, "blob:https://x.test/abc", "")).toBe("image");
  expect(downloadName("a/b:c", "x", "image/gif")).toBe("a-b-c.gif");
});
