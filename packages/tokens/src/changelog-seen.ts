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

/** Each file's latest keep, so calls in one process take turns with it. */
const keeping = new Map<string, Promise<void>>();

const keep = async (app: string, path: string, version: string) => {
  const kept = await readSeenVersion(app);

  if (kept !== undefined && compareVersions(kept, version) >= 0) return;

  const temporary = `${path}.${process.pid}.tmp`;

  await mkdir(dirname(path), { recursive: true });
  await writeFile(temporary, `${version}\n`);
  await rename(temporary, path);
};

/**
 * Keeps `version` as the one an app has shown, unless a newer one is kept
 * already. Calls in one process take turns, so they never move it back or
 * share a temporary file, and each copy of the app writes its own. The file
 * is replaced whole, so a reader never sees half of it.
 */
export const keepSeenVersion = (app: string, version: string) => {
  const path = seenVersionPath(app);

  const next = (keeping.get(path) ?? Promise.resolve())
    // One call failing doesn't stop the next from trying
    .catch(() => undefined)
    .then(() => keep(app, path, version));

  keeping.set(path, next);

  return next;
};
