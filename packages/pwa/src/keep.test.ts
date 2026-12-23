/**
 * Tests which loaded files a page asks its new worker for: its own scripts
 * and styles that no cache holds, and none of an older page's.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import { filesToKeep } from "./keep.ts";

const origin = "https://app.localhost";
const at = (file: string) => `${origin}/${file}`;

// What the new worker kept on install
const cache = new Set([at("index-b2b2b2b2.js"), at("index-c3c3c3c3.css")]);
const held = async (url: string) => cache.has(url);

describe("filesToKeep", () => {
  test("asks for a page's uncached files, and none of an older one's", async () => {
    const own = [at("index-b2b2b2b2.js"), at("index-c3c3c3c3.css")];

    expect(
      await filesToKeep({
        own,
        loaded: [
          ...own,
          at("chart-d4d4d4d4.js"),
          at("chart-d4d4d4d4.js"),
          at("chart-e5e5e5e5.css"),
          at("photo-f6f6f6f6.png"),
          at("api/items"),
          "https://elsewhere.localhost/embed.js",
        ],
        origin,
        held,
      }),
    ).toEqual([at("chart-d4d4d4d4.js"), at("chart-e5e5e5e5.css")]);

    expect(
      await filesToKeep({
        own: [at("index-a1a1a1a1.js"), at("index-c3c3c3c3.css")],
        loaded: [at("chart-a7a7a7a7.js")],
        origin,
        held,
      }),
    ).toEqual([]);
  });
});
