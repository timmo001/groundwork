/**
 * Captions timed from the recorder's step times, the manifest a page reads,
 * and what counts as an out of date clip.
 */
import { afterAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Card } from "./demo-cards.ts";
import { parseDemo } from "./demo-file.ts";
import {
  address,
  demosFolder,
  inputHashes,
  outOfDate,
  readManifest,
  slugOf,
  transcript,
  vtt,
  writeEntry,
} from "./demo-outputs.ts";
import { buildProject } from "./demo-project.ts";
import type { StepMark, Take } from "./demo-record.ts";

const text = `
title: Bakery
source: web
site: { dir: dist }
sound: sound.wav
watch: [src]
steps:
  - { id: a, caption: Open an order, do: [] }
  - { id: b, do: [] }
  - { id: c, caption: "Go <back>", do: [] }
`;

const mark = (id: string, start: number, end: number): StepMark => ({
  id,
  start,
  end,
  presses: [],
  keys: [],
});

const take: Take = {
  id: "wide-1",
  view: "wide",
  video: "wide.mp4",
  width: 1344,
  height: 840,
  duration: 9,
  touch: true,
  background: [{ at: 0, color: "#000000" }],
  pointer: [],
  steps: [mark("a", 0, 2), mark("b", 2, 5), mark("c", 5, 9)],
};

const card = (id: string): [string, Card] => [
  id,
  { id, file: `${id}.png`, width: 400, height: 80, textSize: 58, cut: [] },
];

const root = await mkdtemp(join(tmpdir(), "gw-demo-"));

afterAll(() => rm(root, { recursive: true, force: true }));

describe("captions", () => {
  test("start and end when their steps really did", () => {
    const { captions } = buildProject(
      parseDemo(text),
      [take],
      new Map(["title", "caption.a", "caption.c"].map(card)),
      { background: "#000000", border: "#000000" },
    );

    // The title card holds the first 2.2 seconds.
    expect(vtt(captions)).toBe(
      "WEBVTT\n\n00:00:02.200 --> 00:00:07.200\nOpen an order\n\n00:00:07.200 --> 00:00:11.200\nGo &lt;back&gt;\n",
    );
    expect(transcript(captions)).toBe("- Open an order\n- Go \\<back\\>");
  });

  test("stay one list item each, whatever they start with", () => {
    const texts = ["- One", "2. Two", "Three\n\n- still three", "4.5 stars"];

    expect(
      transcript(
        texts.map((text, index) => ({ from: index, to: index + 1, text })),
      ),
    ).toBe("- \\- One\n- 2\\. Two\n- Three - still three\n- 4\\.5 stars");
  });
});

describe("the manifest", () => {
  test("names what made a clip out of date", async () => {
    const folder = join(root, "docs/demos");
    const path = join(folder, "bakery.demo.yml");

    await mkdir(join(root, ".git"), { recursive: true });
    await Bun.write(path, text);
    await Bun.write(join(root, "sound.wav"), "one");
    await Bun.write(join(root, "src/app.ts"), "one");

    await writeEntry(folder, "bakery", {
      src: address("https://example.com/demos", "bakery-1.mp4"),
      poster: "bakery-1.webp",
      captions: "bakery-1.vtt",
      width: 1920,
      height: 1080,
      title: "Bakery",
      transcript: "- Open an order",
      length: 13.6,
      size: 1,
      made: "2027-01-01T00:00:00.000Z",
      hash: await inputHashes(root, path, text, parseDemo(text)),
    });

    expect((await readManifest(folder)).demos["bakery"]?.src).toBe(
      "https://example.com/demos/bakery-1.mp4",
    );
    expect((await outOfDate(folder)).stale.size).toBe(0);

    await Bun.write(join(root, "sound.wav"), "two");
    await Bun.write(join(root, "src/new.ts"), "two");

    expect((await outOfDate(folder)).stale.get("bakery")).toEqual([
      "its sound changed",
      "a file it watches changed",
    ]);
  });

  test("a changed setup script makes a terminal clip out of date", async () => {
    const repository = join(root, "terminal");
    const folder = join(repository, "docs/demos");
    const path = join(folder, "shell.demo.yml");

    const shell = `
title: Shell
source: terminal
terminal: { setup: setup.sh }
steps:
  - { id: a, do: [] }
`;

    await mkdir(join(repository, ".git"), { recursive: true });
    await Bun.write(path, shell);
    await Bun.write(join(repository, "setup.sh"), "echo one");

    await writeEntry(folder, "shell", {
      src: "shell.mp4",
      poster: "shell.webp",
      captions: "shell.vtt",
      width: 1920,
      height: 1080,
      title: "Shell",
      transcript: "",
      length: 1,
      size: 1,
      made: "2027-01-01T00:00:00.000Z",
      hash: await inputHashes(repository, path, shell, parseDemo(shell)),
    });

    expect((await outOfDate(folder)).stale.size).toBe(0);

    await Bun.write(join(repository, "setup.sh"), "echo two");

    expect((await outOfDate(folder)).stale.get("shell")).toEqual([
      "its setup script changed",
    ]);
  });

  test("watching everything leaves out what a run writes", async () => {
    const repository = join(root, "everything");
    const folder = join(repository, "docs/demos");
    const path = join(folder, "all.demo.yml");
    const all = text.replace("[src]", '["."]').replace("sound: sound.wav", "");

    await mkdir(join(repository, ".git"), { recursive: true });
    await Bun.write(path, all);

    const hash = await inputHashes(repository, path, all, parseDemo(all));

    await Bun.write(join(folder, "manifest.json"), '{ "demos": {} }');
    await Bun.write(join(folder, ".out/all-sheet.png"), "sheet");
    await Bun.write(join(repository, ".git/HEAD"), "ref");

    expect(await inputHashes(repository, path, all, parseDemo(all))).toEqual(
      hash,
    );
  });

  test("demo files are found from anywhere in the repository", () => {
    expect(demosFolder(join(root, "docs/demos"))).toBe(
      join(root, "docs/demos"),
    );
    expect(demosFolder(root)).toBe(join(root, "docs/demos"));
  });

  test("only takes names that are safe in an address", () => {
    expect(() => slugOf("docs/demos/My App.demo.yml")).toThrow("lowercase");
  });
});
