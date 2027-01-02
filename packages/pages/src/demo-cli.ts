/**
 * `groundwork-pages demo`: making a clip, starting a demo file and saying
 * which clips are out of date.
 *
 * @module
 */
import { existsSync } from "node:fs";
import { relative, resolve } from "node:path";

import { newDemo } from "./demo-new.ts";
import { demosFolder, outOfDate } from "./demo-outputs.ts";

export const demoUsage = `Usage:
  groundwork-pages demo <docs/demos/slug.demo.yml> [--base <address>]
  groundwork-pages demo check [folder]
  groundwork-pages demo new <slug> [terminal|recording]

Makes a demo video of a web page or a terminal from its demo file, writing the
clip, captions and poster to .out/ beside it and its entry to manifest.json.
--base is the address the files will be served from; nothing is uploaded.
"check" says which clips are out of date without recording. "new" starts a web
demo, or with "terminal" a terminal one. It needs Bun, Chromium, ffmpeg, Vulkan
and Bloodshot, and a terminal demo also termctrl and the theme's mono font. See
https://groundwork.timmo.dev/workflow/demo-videos`;

const shown = (path: string) => relative(process.cwd(), path);

const check = async (folder: string) => {
  if (!existsSync(folder)) throw new Error(`There's no folder at ${folder}`);

  const { checked, stale } = await outOfDate(folder);

  for (const [slug, reasons] of stale) {
    console.log(`${slug}: out of date`);

    for (const reason of reasons) console.log(`  ${reason}`);
  }

  if (stale.size > 0) process.exit(1);

  console.log(
    checked === 0
      ? `No demo files in ${shown(folder) || "."}`
      : `Demo clips checked: ${checked}, all up to date`,
  );
};

const make = async (file: string, base: string | undefined) => {
  const { makeDemo } = await import("./demo.ts");
  const made = await makeDemo({ file, base });
  const { entry } = made;

  console.log(
    `
Made ${made.slug}: ${entry.length} s, ${(entry.size / 1e6).toFixed(2)} MB

Next:
1. Look at ${shown(made.sheet)} and ${shown(made.files[0] ?? "")}, and have them approved.
2. Upload these, under the same names, to ${base ?? "the address in the manifest"}:
${made.files.map((path) => `     ${shown(path)}`).join("\n")}
3. Then commit ${shown(made.manifest)}. Until the files are up, it points at nothing.`,
  );

  if (!/^(https?:)?\/\/|^\//.test(entry.src)) {
    console.log(
      "\nThe manifest has file names alone: run again with --base <address> to set where they're served from.",
    );
  }
};

export const runDemo = async (
  args: readonly string[],
  base: string | undefined,
) => {
  const [first, second, third] = args;

  if (first === "check" && third === undefined) {
    return check(
      second === undefined ? demosFolder(process.cwd()) : resolve(second),
    );
  }

  if (
    first === "new" &&
    second !== undefined &&
    (third === undefined || third === "terminal" || third === "recording")
  ) {
    const path = await newDemo(second, third ?? "web");

    console.log(`Wrote ${shown(path)}`);

    return;
  }

  if (first !== undefined && second === undefined && first !== "new") {
    return make(first, base);
  }

  console.error(demoUsage);
  process.exit(1);
};
