/**
 * The programs and servers a demo starts, and the one place they're stopped,
 * so a failure or Ctrl+C leaves nothing running.
 *
 * @module
 */
import { spawn } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";

type Stop = () => void | Promise<void>;

const running = new Set<Stop>();
const leftovers = new Set<Stop>();
let stopping: Promise<unknown> | undefined;

/** Seconds a killed program gets to be gone, if something outlives it. */
const gone = 5;

const settle = async (stops: Set<Stop>) => {
  // Again for whatever was started while the last ones were stopping.
  while (stops.size > 0) {
    const batch = [...stops];

    stops.clear();
    await Promise.allSettled(batch.map(async (stop) => await stop()));
  }
};

/** Stops everything still held, then does what was left until after. */
export const stopAll = () => {
  stopping ??= settle(running)
    .then(() => settle(leftovers))
    .finally(() => {
      stopping = undefined;
    });

  return stopping;
};

/** Keeps something to do once everything held has stopped, such as a removal. */
export const afterStop = (tidy: Stop) => {
  leftovers.add(tidy);
};

/** Keeps something to stop if the run is cut short; the result lets go of it. */
export const hold = (stop: Stop) => {
  running.add(stop);

  return () => {
    running.delete(stop);
  };
};

let signalled = false;

/** Whether a signal is what's stopping the run. */
export const interrupted = () => signalled;

/** Stops what's held when the run is interrupted, then leaves. */
export const stopOnSignals = () => {
  for (const [signal, code] of [
    ["SIGINT", 130],
    ["SIGTERM", 143],
    ["SIGHUP", 129],
  ] as const) {
    process.once(signal, () => {
      signalled = true;
      console.error(`\nStopped by ${signal}.`);
      void stopAll().then(() => process.exit(code));
    });
  }
};

/** What a program started, and what those did, where `/proc` says (Linux). */
const descendants = async (pid: number): Promise<number[]> => {
  const tasks = await readdir(`/proc/${pid}/task`).catch(() => []);

  const lists = await Promise.all(
    tasks.map(async (task) =>
      readFile(`/proc/${pid}/task/${task}/children`, "utf8").catch(() => ""),
    ),
  );

  const children = lists.join(" ").split(" ").filter(Boolean).map(Number);
  const theirs = await Promise.all(children.map(descendants));

  return [...children, ...theirs.flat()];
};

const alive = (pid: number) => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};

export interface Ran {
  readonly code: number;
  /** All of it, or only its end when it was echoed, as `stderr` always is. */
  readonly stdout: Buffer;
  readonly stderr: string;
}

/**
 * Runs a program in its own process group, so stopping it stops what it
 * started too. `echo` passes its output through as it comes.
 */
export const run = (
  command: readonly string[],
  options: {
    readonly cwd?: string;
    readonly echo?: boolean;
    readonly env?: Readonly<NodeJS.ProcessEnv>;
    /** Seconds before it's stopped. */
    readonly limit?: number;
    /**
     * Seconds it gets to clean up after a SIGTERM before it's killed. Left
     * out, stopping kills it at once.
     */
    readonly grace?: number;
  } = {},
) =>
  new Promise<Ran>((resolve, reject) => {
    const [program = "", ...args] = command;

    const child = spawn(program, args, {
      cwd: options.cwd,
      env: options.env,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });

    const ended = new Promise<void>((done) => {
      child.once("close", () => done());
    });

    const signal = (name: NodeJS.Signals, pid = -(child.pid ?? 0)) => {
      try {
        if (pid !== 0) process.kill(pid, name);
      } catch {
        // Nothing of it is left to stop.
      }
    };

    const endedWithin = async (seconds: number) => {
      let waited: ReturnType<typeof setTimeout> | undefined;

      await Promise.race([
        ended,
        new Promise<void>((done) => {
          waited = setTimeout(done, seconds * 1000);
        }),
      ]);
      clearTimeout(waited);
    };

    const kill = async () => {
      if (options.grace !== undefined) {
        signal("SIGTERM");
        await endedWithin(options.grace);
      }

      // Found while they're still its descendants, since some, such as
      // Bloodshot's ffmpeg, are in groups of their own.
      const others =
        child.pid === undefined ? [] : await descendants(child.pid);

      // Whatever it left behind in its group goes with it.
      signal("SIGKILL");

      for (const pid of others) signal("SIGKILL", pid);

      await endedWithin(gone);

      for (let tries = 0; tries < gone * 20 && others.some(alive); tries++) {
        await Bun.sleep(50);
      }
    };

    const release = hold(kill);

    const timer =
      options.limit === undefined
        ? undefined
        : setTimeout(() => void kill(), options.limit * 1000);

    let stdout: Buffer[] = [];
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout.push(chunk);

      if (options.echo === true) {
        process.stdout.write(chunk);
        stdout = [Buffer.concat(stdout).subarray(-20_000)];
      }
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr = `${stderr}${chunk.toString()}`.slice(-20_000);

      if (options.echo === true) process.stderr.write(chunk);
    });
    child.on("error", (error) => {
      release();
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      release();
      resolve({ code: code ?? 1, stdout: Buffer.concat(stdout), stderr });
    });
  });

/** Runs a program that has to succeed, saying what it was for when it doesn't. */
export const must = async (
  what: string,
  command: readonly string[],
  options: Parameters<typeof run>[1] = {},
) => {
  const ran = await run(command, options);

  if (ran.code !== 0) {
    const said = `${ran.stderr}\n${ran.stdout.toString()}`.trim();

    throw new Error(`${what} failed:\n${said.slice(-2_000)}`);
  }

  return ran;
};
