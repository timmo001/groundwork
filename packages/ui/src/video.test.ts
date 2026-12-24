/** Tests for the file name `gw-video` saves under, and when it renews. */
import { describe, expect, test } from "bun:test";

import { renewsAddress, videoDownloadName } from "./video.js";

describe("videoDownloadName", () => {
  test("keeps a name that has its extension", () => {
    expect(videoDownloadName("Door.MP4", "/clips/a.webm")).toBe("Door.MP4");
  });

  test("takes a missing extension from the address or data type", () => {
    expect(videoDownloadName("Door 1.5", "/a.webm?t=1")).toBe("Door 1.5.webm");
    expect(videoDownloadName("", "data:video/mp4;base64,AAAA")).toBe(
      "video.mp4",
    );
  });

  test("uses the address's last part, without path characters", () => {
    expect(videoDownloadName("", "https://x.test/a/My%20clip.mov?sig=1")).toBe(
      "My clip.mov",
    );
    expect(videoDownloadName("a/b: c", "blob:https://x.test/1")).toBe("a-b- c");
    expect(videoDownloadName("", "/%E0%A4%A")).toBe("video");
  });
});

describe("renewsAddress", () => {
  const dead = { code: 2, tries: 0, resolvable: true };

  test("asks again for a network or source error, twice at most", () => {
    expect(renewsAddress(dead)).toBe(true);
    expect(renewsAddress({ ...dead, code: 4, tries: 1 })).toBe(true);
    expect(renewsAddress({ ...dead, tries: 2 })).toBe(false);
  });

  test("gives up on a corrupt file, or with nothing to ask", () => {
    expect(renewsAddress({ ...dead, code: 3 })).toBe(false);
    expect(renewsAddress({ ...dead, resolvable: false })).toBe(false);
  });
});
