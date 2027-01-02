/**
 * The mono font a terminal demo is drawn in. Geist Mono is fetched from
 * Vercel's release, checked and kept in the cache folder, and only termctrl is
 * told where it is, so nothing is installed. Another theme's font has to be.
 *
 * @module
 */
import { mkdir, rename } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

import { run } from "./demo-run.ts";

const version = "1.10.0";

const release = `https://raw.githubusercontent.com/vercel/geist-font/v${version}`;

/** The two variable fonts, which hold every weight, and their license. */
const geistMono = [
  {
    name: "GeistMono[wght].ttf",
    url: `${release}/fonts/GeistMono/variable/GeistMono%5Bwght%5D.ttf`,
    size: 171_968,
    sha256: "87c2aff9723544a9adaea19d92e42a33705c9723624801b6e0224c2206a6af0d",
  },
  {
    name: "GeistMono-Italic[wght].ttf",
    url: `${release}/fonts/GeistMono/variable/GeistMono-Italic%5Bwght%5D.ttf`,
    size: 182_676,
    sha256: "632bed258f849dec44d33b3cd2b0c8399821d530c087ed95ac7131016f7f895f",
  },
  {
    name: "OFL.txt",
    url: `${release}/OFL.txt`,
    size: 4_384,
    sha256: "021caa749f89fecd7c2e40a50499de29e84d2bc19251659b47d499c2fbfffc17",
  },
];

type Pinned = (typeof geistMono)[number];

const matches = (data: Uint8Array, file: Pinned) =>
  data.length === file.size &&
  new Bun.CryptoHasher("sha256").update(data).digest("hex") === file.sha256;

/** Keeps a pinned file in `folder`, fetched once and checked every time. */
const keep = async (file: Pinned, folder: string) => {
  const path = join(folder, file.name);
  const kept = Bun.file(path);

  if ((await kept.exists()) && matches(await kept.bytes(), file)) return;

  try {
    const response = await fetch(file.url, {
      signal: AbortSignal.timeout(60_000),
    });

    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }

    const data = new Uint8Array(await response.arrayBuffer());

    if (!matches(data, file)) {
      throw new Error("its size or SHA-256 isn't the pinned one");
    }

    // Renamed into place, so another run never reads half a file.
    const part = `${path}.${process.pid}`;

    await Bun.write(part, data);
    await rename(part, path);
  } catch (error) {
    const said = error instanceof Error ? error.message : String(error);

    throw new Error(`Couldn't get Geist Mono from ${file.url}: ${said}`, {
      cause: error,
    });
  }
};

const xml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** A fontconfig setup with `folder`'s fonts as well as the system's. */
const fontsAlso = (folder: string) => {
  const own = process.env["FONTCONFIG_FILE"] || undefined;

  const systems =
    own === undefined
      ? [
          "/etc/fonts/fonts.conf",
          "/opt/homebrew/etc/fonts/fonts.conf",
          "/usr/local/etc/fonts/fonts.conf",
        ]
      : [own];

  return [
    '<?xml version="1.0"?>',
    '<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">',
    "<fontconfig>",
    ...systems.map(
      (system) => `<include ignore_missing="yes">${xml(system)}</include>`,
    ),
    `<dir>${xml(folder)}</dir>`,
    "</fontconfig>",
  ].join("\n");
};

/**
 * termctrl draws with the fonts fontconfig knows, and leaves out or swaps text
 * in one it doesn't.
 */
const checkFont = async (family: string, env: NodeJS.ProcessEnv) => {
  if (family === "") {
    throw new Error("The theme names no mono font to draw the terminal in");
  }

  if (Bun.which("fc-list") === null) {
    throw new Error("A terminal demo needs fontconfig's fc-list");
  }

  const found = (
    await run(["fc-list", `:family=${family}`, "file"], { env })
  ).stdout.toString();

  if (/\.(ttf|otf|ttc):/i.test(found)) return;

  throw new Error(
    `The terminal is drawn in ${family}, the theme's mono font, which isn't installed. Put its .ttf or .otf files in ~/.local/share/fonts, then run fc-cache.`,
  );
};

/** The environment to run termctrl in, where it can draw in `family`. */
export const terminalFont = async (
  family: string,
  dir: string,
): Promise<NodeJS.ProcessEnv> => {
  if (family !== "Geist Mono") {
    await checkFont(family, process.env);

    return process.env;
  }

  const cache = process.env["XDG_CACHE_HOME"] || join(homedir(), ".cache");
  const folder = join(cache, "groundwork", `geist-mono-${version}`);

  await mkdir(folder, { recursive: true });

  for (const file of geistMono) await keep(file, folder);

  const config = resolve(dir, "fonts.conf");

  await Bun.write(config, fontsAlso(folder));

  const env = { ...process.env, FONTCONFIG_FILE: config };

  await checkFont(family, env);

  return env;
};
