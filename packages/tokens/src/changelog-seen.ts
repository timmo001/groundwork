/**
 * Where a TUI or CLI keeps the version its what's new last showed: a small
 * file in the app's folder under `$XDG_STATE_HOME`, by default
 * `~/.local/state`, holding the version alone. It needs a file system, so
 * it's an entry of its own; a web app keeps the version in its browser
 * storage instead. Pair it with `whatsNew` from the `changelog` entry.
 *
 * @module
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { compareVersions, isStableVersion } from "./changelog.ts";

/** The file an app's seen version is kept in, such as `~/.local/state/kestrel/whats-new-seen`. */
export const seenVersionPath = (app: string) =>
  join(
    process.env.XDG_STATE_HOME || join(homedir(), ".local", "state"),
    app,
    "whats-new-seen",
  );

/** The version an app last showed in its what's new, or `undefined` before it has shown any. */
export const readSeenVersion = async (
  app: string,
): Promise<string | undefined> => {
  const version = (
    await readFile(seenVersionPath(app), "utf8").catch(() => "")
  ).trim();

  return isStableVersion(version) ? version : undefined;
};

/**
 * Keeps `version` as the one an app has shown, unless a newer one is kept
 * already, so two copies of the app starting at once never move it back.
 * The file is replaced whole, so a reader never sees half of it.
 */
export const keepSeenVersion = async (app: string, version: string) => {
  const kept = await readSeenVersion(app);

  if (kept !== undefined && compareVersions(kept, version) >= 0) return;

  const path = seenVersionPath(app);
  const temporary = `${path}.${process.pid}.tmp`;

  await mkdir(dirname(path), { recursive: true });
  await writeFile(temporary, `${version}\n`);
  await rename(temporary, path);
};
