/**
 * A tear model test for the sync: a QML item copied into two apps, with
 * edits to the source and either copy and deleted copies between runs. Each
 * run must lose no edit, leave every copy matching the source or flagged,
 * and leave nothing for a second run to do. `mise run test` runs it.
 *
 * @module
 */
// The host edits the files and sets up git from outside the sync, as a person
// would, so it uses Node directly; the sync itself runs on Effect's services
// oxlint-disable-next-line timmo-effect/prefer-platform-services -- see above
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
// oxlint-disable-next-line timmo-effect/prefer-platform-services -- see above
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { assert, choice, host, test, type Choice } from "@anomaly/tear/mbt";
import { Effect, Schema } from "effect";
import { Lock, Registry } from "./schema.ts";
import { run } from "./sync.ts";

type Act =
  | { readonly op: "editSource"; readonly text: string }
  | { readonly op: "editCopy"; readonly app: number; readonly text: string }
  | { readonly op: "deleteCopy"; readonly app: number }
  | { readonly op: "sync" };

/** What the files hold: the source, each copy and each copy's locked text. */
interface Files {
  readonly source: string;
  readonly copies: readonly (string | null)[];
  readonly locked: readonly (string | null)[];
}

interface Synced {
  readonly before: Files;
  readonly after: Files;
  readonly changes: readonly Change[];
  readonly again: readonly Change[];
}

/** A change the sync reports, with its app by folder name. */
interface Change {
  readonly app: string;
  readonly path: string;
  readonly change: string;
}

type Reply = Synced | { readonly error: string } | null;

interface Workspace {
  readonly groundwork: string;
  readonly apps: readonly string[];
}

const texts = ["one", "two", "three"];

const sourcePath = "qml/Card.qml";

const copyPath = "ui/Card.qml";

const registry = Schema.decodeUnknownSync(Registry)({
  items: [
    { name: "card", kind: "qml", description: "A card", files: [sourcePath] },
  ],
});

const hash = (text: string) => createHash("sha256").update(text).digest("hex");

const readIf = (file: string) =>
  existsSync(file) ? readFileSync(file, "utf8") : null;

const readLock = Schema.decodeUnknownSync(Schema.fromJsonString(Lock));

/** The text each copy's lock records, known when it's one of `texts`. */
const files = ({ groundwork, apps }: Workspace): Files => {
  const byHash = new Map(texts.map((text) => [hash(text), text]));

  return {
    source: readFileSync(join(groundwork, sourcePath), "utf8"),
    copies: apps.map((app) => readIf(join(app, copyPath))),
    locked: apps.map((app) => {
      const lock = readIf(join(app, "sync.lock.json"));
      const copy = lock === null ? undefined : readLock(lock).copies[copyPath];

      return copy === undefined ? null : (byHash.get(copy.hash) ?? copy.hash);
    }),
  };
};

/** Runs the sync, naming each change's app by its folder, as the trial's root differs every time. */
const sync = async (apps: readonly string[]) =>
  (
    await Effect.runPromise(
      run(registry, apps).pipe(Effect.provide(NodeServices.layer)),
    )
  ).map((change) => ({ ...change, app: basename(change.app) }));

const workspace = host<Workspace, Act, Reply, Files>({
  open: () => {
    const root = mkdtempSync(join(tmpdir(), "tear-sync-"));
    const groundwork = join(root, "groundwork");
    const apps = ["a", "b"].map((name) => join(root, name));

    mkdirSync(join(groundwork, "qml"), { recursive: true });
    writeFileSync(join(groundwork, sourcePath), "one");

    for (const app of apps) {
      mkdirSync(app);
      writeFileSync(
        join(app, "sync.json"),
        JSON.stringify({ items: { card: "ui" } }),
      );
    }

    execFileSync("git", ["init", "-q", groundwork]);

    execFileSync("git", [
      "-C",
      groundwork,
      "-c",
      "user.name=tear",
      "-c",
      "user.email=tear@example.invalid",
      "commit",
      "-q",
      "--allow-empty",
      "-m",
      "Start",
    ]);

    process.env.GROUNDWORK_DIR = groundwork;

    return { groundwork, apps };
  },
  act: async (space, action) => {
    switch (action.op) {
      case "editSource":
        writeFileSync(join(space.groundwork, sourcePath), action.text);

        return null;
      case "editCopy": {
        const app = space.apps[action.app] ?? "";

        mkdirSync(join(app, "ui"), { recursive: true });
        writeFileSync(join(app, copyPath), action.text);

        return null;
      }

      case "deleteCopy":
        rmSync(join(space.apps[action.app] ?? "", copyPath), { force: true });

        return null;
      case "sync": {
        const before = files(space);

        try {
          const changes = await sync(space.apps);
          const after = files(space);
          const again = await sync(space.apps);

          return { before, after, changes, again };
        } catch (error) {
          return { error: String(error) };
        }
      }
    }
  },
  observe: files,
  close: ({ groundwork }) =>
    rmSync(join(groundwork, ".."), { recursive: true, force: true }),
});

const isSynced = (reply: unknown): reply is Synced =>
  reply instanceof Object && "after" in reply;

export default test<Act, null, { workspace: typeof workspace }>({
  id: "sync-two-apps",
  maxSteps: 12,
  hosts: { workspace },
  state: () => null,
  choices: (): Choice<Act>[] => [
    choice<Act>({ op: "sync" }, 3),
    ...texts.map((text) => choice<Act>({ op: "editSource", text })),
    ...[0, 1].flatMap((app) => [
      ...texts.map((text) => choice<Act>({ op: "editCopy", app, text })),
      choice<Act>({ op: "deleteCopy", app }),
    ]),
  ],
  act(w, action) {
    w.hosts.workspace.send(action);
  },
  reply(_, sent, reply) {
    if (sent.action.op !== "sync") return;

    assert(isSynced(reply), "sync-runs", JSON.stringify(reply));

    if (!isSynced(reply)) return;

    const { before, after, changes, again } = reply;
    const kept = [after.source, ...after.copies];

    // An edit is a copy that differs from what was last copied into it
    for (const [index, copy] of before.copies.entries()) {
      if (copy === null || copy === before.locked[index]) continue;

      assert(
        kept.includes(copy),
        "copy-edit-kept",
        `app ${index}'s edit "${copy}" is gone: ${JSON.stringify({ before, after })}`,
      );
    }

    // The source only gives way to an edit when it was copied out as it is
    assert(
      after.source === before.source || before.locked.includes(before.source),
      "source-edit-kept",
      `the source's edit "${before.source}" is gone: ${JSON.stringify({ before, after })}`,
    );

    for (const [index, copy] of after.copies.entries()) {
      const flagged = changes.some(
        (change) =>
          change.change === "flagged" && change.app === ["a", "b"][index],
      );

      assert(
        copy === after.source || flagged,
        "copy-matches-or-flagged",
        `app ${index} holds "${copy}" against "${after.source}" unflagged: ${JSON.stringify({ before, after, changes })}`,
      );
    }

    assert(
      again.every((change) => change.change === "flagged"),
      "second-run-idle",
      `a second run still changed: ${JSON.stringify(again)}`,
    );
  },
});
