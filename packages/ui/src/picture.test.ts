/**
 * Tests the picture zoom's steps and where a zoomed picture can move, and how
 * a steering drag becomes a speed and a way to go.
 *
 * @module
 */
/// <reference types="bun" />
import { expect, test } from "bun:test";
import {
  clampPicture,
  picturePlace,
  wholePicture,
  zoomPictureStep,
  zoomPictureTo,
} from "./picture-zoom.js";
import { steerDirection, steerSpeed } from "./steer.js";

const surface = { width: 400, height: 300 };

test("zooming steps 25% at a time from whole, and back", () => {
  const place = picturePlace(wholePicture, surface);
  const zoomed = zoomPictureStep(wholePicture, 1, place);

  expect(zoomed?.level).toBe(1.25);
  expect(
    zoomed && zoomPictureStep(zoomed, -1, picturePlace(zoomed, surface)),
  ).toEqual(wholePicture);
  expect(zoomPictureStep(wholePicture, -1, place)).toBeUndefined();
});

test("filling a surface of another shape is a step of its own", () => {
  // A 4:3 picture on a 16:9 surface fills it at 4/3
  const wide = { width: 1600, height: 900 };
  const picture = { width: 1200, height: 900 };

  let view =
    zoomPictureStep(
      wholePicture,
      1,
      picturePlace(wholePicture, wide, picture),
    ) ?? wholePicture;

  expect(view.level).toBe(1.25);

  view = zoomPictureStep(view, 1, picturePlace(view, wide, picture)) ?? view;
  expect(view.level).toBe("fill");
  expect(picturePlace(view, wide, picture).scale).toBeCloseTo(4 / 3);
});

test("the point zoomed around stays where it is", () => {
  const at = { x: 0.25, y: -0.25 };

  const view = zoomPictureTo(
    wholePicture,
    2,
    picturePlace(wholePicture, surface),
    at,
  );

  expect((at.x - view.pan.x) / 2).toBeCloseTo(at.x);
  expect((at.y - view.pan.y) / 2).toBeCloseTo(at.y);
});

test("a zoomed picture can't move past its edges, and a whole one can't move", () => {
  const view = { level: 2, pan: { x: 5, y: -5 } };

  expect(clampPicture(view, picturePlace(view, surface)).pan).toEqual({
    x: 0.5,
    y: -0.5,
  });
  expect(
    clampPicture(
      { level: 1, pan: { x: 1, y: 1 } },
      picturePlace(wholePicture, surface),
    ).pan,
  ).toEqual({ x: 0, y: 0 });
});

test("zooming stops at 800%", () => {
  const view = zoomPictureTo(
    wholePicture,
    20,
    picturePlace(wholePicture, surface),
  );

  expect(view.level).toBe(8);
  expect(zoomPictureStep(view, 1, picturePlace(view, surface))).toBeUndefined();
});

test("a steering drag is still near its start, then speeds up to full", () => {
  expect(steerSpeed(0.01)).toBe(0);
  expect(steerSpeed(-0.02)).toBe(0);
  expect(steerSpeed(0.4)).toBe(1);
  expect(steerSpeed(-0.8)).toBe(-1);
  expect(steerSpeed(0.2)).toBeGreaterThan(0);
  expect(steerSpeed(0.2)).toBeLessThan(0.5);
});

test("something that turns one way at a time goes the faster way", () => {
  expect(steerDirection(0.6, 0.2)).toBe("right");
  expect(steerDirection(-0.6, 0.2)).toBe("left");
  expect(steerDirection(0.1, -0.5)).toBe("up");
  expect(steerDirection(0, 0.5)).toBe("down");
  expect(steerDirection(0, 0)).toBeUndefined();
});
