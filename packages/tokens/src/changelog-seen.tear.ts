/**
 * A tear model test for `keepSeenVersion`: copies of an app starting at once
 * each keep the version they showed, and the kept one never moves back.
 * `mise run test` runs it after the unit tests.
 *
 * @module
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  assert,
  choice,
  expect,
  host,
  test,
  type Choice,
} from "@anomaly/tear/mbt";
import { compareVersions } from "./changelog.ts";
import { keepSeenVersion, readSeenVersion } from "./changelog-seen.ts";

interface Act {
  readonly keep: string;
}

type Reply = { readonly ok: true } | { readonly error: string };

interface Snap {
  readonly seen: string | null;
}

/** The newest version any call asked to keep: the file can't say that. */
interface State {
  newest: string | null;
}

const versions = ["1.0.0", "1.1.0", "2.0.0"];

const app = "tear-seen";

const seen = host<{ readonly dir: string }, Act, Reply, Snap>({
  open: () => {
    const dir = mkdtempSync(join(tmpdir(), "tear-seen-"));

    process.env.XDG_STATE_HOME = dir;

    return { dir };
  },
  act: async (_, { keep }) => {
    try {
      await keepSeenVersion(app, keep);

      return { ok: true };
    } catch (error) {
      // The code alone, since the message names this trial's folder
      return {
        error:
          error instanceof Error && "code" in error
            ? String(error.code)
            : String(error),
      };
    }
  },
  observe: async () => ({ seen: (await readSeenVersion(app)) ?? null }),
  close: ({ dir }) => rmSync(dir, { recursive: true, force: true }),
});

export default test<Act, State, { seen: typeof seen }>({
  id: "keep-seen-version",
  maxSteps: 8,
  concurrency: 2,
  hosts: { seen },
  state: () => ({ newest: null }),
  choices: (): Choice<Act>[] =>
    versions.map((version) => choice<Act>({ keep: version })),
  act(w, action) {
    if (
      w.state.newest === null ||
      compareVersions(action.keep, w.state.newest) > 0
    ) {
      w.state.newest = action.keep;
    }

    w.hosts.seen.send(action);
  },
  reply(_, sent, reply) {
    assert(
      !(reply instanceof Object && "error" in reply),
      "keep-succeeds",
      `keeping ${sent.action.keep} failed: ${JSON.stringify(reply)}`,
    );
  },
  check(w) {
    expect(w.snapshots.seen.seen, "newest-kept").toEqual(w.state.newest);
  },
});
