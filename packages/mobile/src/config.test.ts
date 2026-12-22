/**
 * Tests for the mobile config's defaults and each option turning off. The
 * template build writes `resolveConfig`'s result as JSON for the Kotlin
 * shell, which reads each field by name and keeps its own default for one
 * it can't find, so a renamed or dropped field would silently stay on.
 */
import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import {
  resolveConfig,
  type MobileConfig,
  type ResolvedMobileConfig,
} from "./config.ts";

const flags = [
  "shares",
  "notifications",
  "push",
  "deepLinks",
  "externalLinks",
  "back",
  "downloads",
  "media",
  "files",
  "speech",
  "androidTheme",
  "systemBars",
  "devTools",
] as const satisfies readonly (keyof MobileConfig)[];

/** The resolved config as the shell receives it. */
const asJson = (config?: MobileConfig): ResolvedMobileConfig =>
  JSON.parse(JSON.stringify(resolveConfig(config)));

describe("resolveConfig", () => {
  test("an empty config turns on every default", () => {
    expect(asJson({})).toEqual({
      url: null,
      origins: [],
      shares: true,
      notifications: true,
      push: true,
      answerInPlace: false,
      deepLinks: true,
      externalLinks: true,
      externalSchemes: ["mailto", "tel"],
      back: true,
      downloads: true,
      media: true,
      files: true,
      speech: true,
      androidTheme: true,
      systemBars: true,
      devTools: true,
      labels: {
        notifications: "Notifications",
        ongoing: "Ongoing",
        downloadFinished: "Download finished",
        fileSaved: "Saved to Downloads",
        reply: "Reply",
        replyHint: "Write a reply",
        answerFailed: "Couldn't send",
      },
    });
  });

  test("answerInPlace defaults off and can be opted into", () => {
    expect(asJson({}).answerInPlace).toBe(false);
    expect(asJson({ answerInPlace: true }).answerInPlace).toBe(true);
  });

  test("each option can be turned off, and stays off in the JSON", () => {
    for (const flag of flags) {
      const json = asJson({ [flag]: false });

      expect(json[flag], flag).toBe(false);
      expect(
        flags.filter((other) => other !== flag && json[other] !== true),
        flag,
      ).toEqual([]);
    }

    expect(asJson({ externalSchemes: [] }).externalSchemes).toEqual([]);
  });

  test("keeps the default labels the config doesn't give", () => {
    expect(asJson({ labels: { ongoing: "En cours" } }).labels).toEqual({
      notifications: "Notifications",
      ongoing: "En cours",
      downloadFinished: "Download finished",
      fileSaved: "Saved to Downloads",
      reply: "Reply",
      replyHint: "Write a reply",
      answerFailed: "Couldn't send",
    });
  });
});

test("gives every field the Kotlin shell reads, by the same name", async () => {
  const kotlin = await Bun.file(
    join(
      import.meta.dir,
      "../android/shell/src/main/java/dev/timmo/groundwork/shell/ShellConfig.kt",
    ),
  ).text();

  const byName = (a: string, b: string) => a.localeCompare(b);

  const read = (pattern: RegExp) =>
    [
      ...new Set(
        [...kotlin.matchAll(pattern)].flatMap((match) => match[1] ?? []),
      ),
    ].toSorted(byName);

  const { labels, ...fields } = resolveConfig();

  expect(read(/(?:flag|strings|isNull|getString)\("(\w+)"/g)).toEqual(
    Object.keys(fields).toSorted(byName),
  );
  expect(read(/labels\.optString\("(\w+)"/g)).toEqual(
    Object.keys(labels).toSorted(byName),
  );
});
