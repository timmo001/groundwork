/**
 * Property tests for `checkPage`: anything a page loads from the web other
 * than a picture, or from a file beside it, is reported, whichever element
 * loads it, since the Inbox would stop it.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { checkPage } from "./check.ts";

/** Each element that loads a file, written around its address. */
const loader = gen.constantFrom(
  (url: string) => `<script src="${url}"></script>`,
  (url: string) => `<link rel="stylesheet" href="${url}">`,
  (url: string) => `<iframe src="${url}"></iframe>`,
  (url: string) => `<video src="${url}"></video>`,
  (url: string) => `<audio src="${url}"></audio>`,
  (url: string) => `<video><source src="${url}"></video>`,
  (url: string) => `<embed src="${url}">`,
  (url: string) => `<object data="${url}"></object>`,
);

const address = gen.constantFrom(
  "https://cdn.example/file",
  "//cdn.example/file",
  "clip.mp4",
  "./media/clip.webm",
);

propTest(
  "a file from the web or beside the page is reported",
  property(loader, address, (write, url) => {
    const { errors, warnings } = checkPage(
      `<!doctype html><body>${write(url)}</body>`,
    );

    expect(errors.length + warnings.length, write(url)).toBeGreaterThan(0);
  }),
);
