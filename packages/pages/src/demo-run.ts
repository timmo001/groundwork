/**
 * The programs and servers a demo starts, and the one place they're stopped,
 * so a failure or Ctrl+C leaves nothing running.
 *
 * @module
 */
import { spawn } from "node:child_process";

type Stop = () => void | Promise<void>;

const running = new Set<Stop>();
let stopping: Promise<unknown> | undefined;

/** Stops everything still held. */
export const stopAll = () => {
  stopping ??= Promise.allSettled(
    [...running].map(async (stop) => await stop()),
  ).finally(() => {
    running.clear();
    stopping = undefined;
  });

  return stopping;
};

/** Keeps something to stop if the run is cut short; the result lets go of it. */
export const hold = (stop: Stop) => {
  running.add(stop);

  return () => {
    running.delete(stop);
  };
};

/** Stops what's held when the run is interrupted, then leaves. */
export const stopOnSignals = () => {
  for (const [signal, code] of [
    ["SIGINT", 130],
    ["SIGTERM", 143],
    ["SIGHUP", 129],
  ] as const) {
    process.once(signal, () => {
      console.error(`\nStopped by ${signal}.`);
      void stopAll().then(() => process.exit(code));
    });
  }
};

export interface Ran {
  readonly code: number;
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

    const signal = (name: NodeJS.Signals) => {
      try {
        if (child.pid !== undefined) process.kill(-child.pid, name);
      } catch {
        // Nothing of it is left to stop.
      }
    };

    const kill = async () => {
      if (options.grace !== undefined) {
        signal("SIGTERM");

        let waited: ReturnType<typeof setTimeout> | undefined;

        await Promise.race([
          ended,
          new Promise<void>((done) => {
            waited = setTimeout(done, (options.grace ?? 0) * 1000);
          }),
        ]);
        clearTimeout(waited);
      }

      // Whatever it left behind in its group goes with it.
      signal("SIGKILL");
    };

    const release = hold(kill);

    const timer =
      options.limit === undefined
        ? undefined
        : setTimeout(() => void kill(), options.limit * 1000);

    const stdout: Buffer[] = [];
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout.push(chunk);

      if (options.echo === true) process.stdout.write(chunk);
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
