/**
 * Records a terminal demo with termctrl: Bash in a throwaway HOME and folder,
 * drawn in the theme's colors and mono font at the size the video shows it,
 * with each step's times taken from termctrl's markers.
 *
 * @module
 */
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import type { TerminalAction, TerminalDemo } from "./demo-file.ts";
import { leastText } from "./demo-check.ts";
import { footageRoom, type StepMark, type Take } from "./demo-record.ts";
import { hold, must, run } from "./demo-run.ts";

export const termctrlVersion = "1.2.1";

/** How long one wait gets, as long as the web recorder's. */
const limit = 60_000;

/** termctrl's type size for each pixel of a cell's height. */
const typeSize = 0.78;

/** A cell's width for its height, in a mono font 0.6 of its size wide. */
const cellRatio = 0.6 * typeSize;

/** Room round the cells, cut off again so termctrl's rounded corners go too. */
const edge = 10;

/** Scaling that doesn't drift a color by a step or two. */
const exact = "flags=accurate_rnd+full_chroma_int";

const sleep = (seconds: number) => Bun.sleep(seconds * 1000);

/** The theme's colors as a terminal has them. */
export interface TerminalColors {
  readonly background: string;
  readonly foreground: string;
  readonly cursor: string;
  /** The 16 ANSI colors, black to bright white. */
  readonly ansi: readonly string[];
}

export const findTermctrl = async () => {
  const path = Bun.which("termctrl");

  const said =
    path === null
      ? undefined
      : (await run([path, "--version"])).stdout.toString().trim();

  if (path === null || said !== `termctrl ${termctrlVersion}`) {
    const found =
      path === null ? "termctrl isn't installed" : `${path} is ${said}`;

    throw new Error(
      `${found}; a terminal demo needs termctrl ${termctrlVersion}. Get it with "mise use -g cargo:terminal-control@${termctrlVersion}" or "cargo install terminal-control --version ${termctrlVersion} --locked".`,
    );
  }

  return path;
};

/** The largest even-sized cells that fit the room a clip gets. */
const cellsFor = (cols: number, rows: number) => {
  for (let width = 30; width > 0; width--) {
    const height = Math.round(width / cellRatio);

    if (
      cols * width <= footageRoom.width &&
      rows * height <= footageRoom.height &&
      (cols * width) % 2 === 0 &&
      (rows * height) % 2 === 0
    ) {
      const size = height * typeSize;

      if (size >= leastText) return { width, height };

      break;
    }
  }

  throw new Error(
    `terminal: ${cols} cols by ${rows} rows makes text under ${leastText}px; use fewer`,
  );
};

/**
 * All the recorded shell's environment is: nothing of the person's own, so no
 * name, home path or token gets on film.
 */
export const shellEnv = (dir: string) => ({
  HOME: join(dir, "home"),
  PATH: `${join(dir, "home", ".local", "bin")}:/usr/local/bin:/usr/bin:/bin`,
  SHELL: "/bin/bash",
  USER: "demo",
  LOGNAME: "demo",
  TERM: "xterm-256color",
  COLORTERM: "truecolor",
  LANG: "C.UTF-8",
  HISTFILE: "/dev/null",
});

/**
 * The scratch HOME, with a Git author for `setup` and the shell, so no commit
 * takes the person's name from the machine. One set by the script or its
 * repository still wins.
 */
export const makeHome = async (dir: string) => {
  const { HOME } = shellEnv(dir);

  // Git reads ~/.gitconfig over this one, so any the script writes wins.
  const config = join(HOME, ".config", "git");

  await mkdir(join(HOME, ".local", "bin"), { recursive: true });
  await mkdir(config, { recursive: true });
  await Bun.write(
    join(config, "config"),
    "[user]\n\tname = Demo\n\temail = demo@example.com\n",
  );
};

/**
 * A Bash that reads no startup files, and writes each command's exit status to
 * `done` before it shows the prompt again.
 */
export const shellCommand = (dir: string, done: string) => [
  "env",
  "-i",
  ...Object.entries(shellEnv(dir)).map(([name, value]) => `${name}=${value}`),
  "PS1=\\[\\e[36m\\]$\\[\\e[0m\\] ",
  `PROMPT_COMMAND=printf '%s\\n' "$?" >> '${done}'`,
  "bash",
  "--noprofile",
  "--norc",
];

/**
 * Run as root of a user namespace with a host name and mounts of its own:
 * names the machine and the user `demo`, then carries on as an ordinary user.
 */
const naming = `set -e
hostname demo
mount --bind "$0/passwd" /etc/passwd
mount --bind "$0/group" /etc/group
if [ -e /etc/hostname ]; then mount --bind "$0/hostname" /etc/hostname; fi
if [ -e /etc/hosts ]; then mount --bind "$0/hosts" /etc/hosts; fi
exec unshare --user --map-user=1000 --map-group=1000 -- "$@"`;

/**
 * Turns a command into one run as user `demo` on host `demo`, or undefined
 * where the machine can't: it takes Linux's user namespaces, unshare and
 * hostname. The names are kept in `dir`.
 */
export const asDemo = async (dir: string) => {
  if (Bun.which("unshare") === null) return undefined;

  await Bun.write(
    join(dir, "passwd"),
    `demo:x:1000:1000:Demo:${shellEnv(dir).HOME}:/bin/bash\nnobody:x:65534:65534:Nobody:/:/usr/bin/nologin\n`,
  );
  await Bun.write(join(dir, "group"), "demo:x:1000:\nnobody:x:65534:\n");
  await Bun.write(join(dir, "hostname"), "demo\n");
  await Bun.write(
    join(dir, "hosts"),
    "127.0.0.1 localhost\n::1 localhost\n127.0.1.1 demo\n",
  );

  const wrapped = (command: readonly string[]) => [
    "unshare",
    "--user",
    "--map-root-user",
    "--uts",
    "--mount",
    "--",
    "sh",
    "-c",
    naming,
    dir,
    ...command,
  ];

  const tried = await run(wrapped(["sh", "-c", "id -un; id -gn; uname -n"]), {
    limit: 10,
  });

  return tried.code === 0 && tried.stdout.toString() === "demo\ndemo\ndemo\n"
    ? wrapped
    : undefined;
};

/** Hides the setting up from the shell, then gives it the theme's colors. */
const dress = (colors: TerminalColors) => {
  const osc = [
    `10;${colors.foreground}`,
    `11;${colors.background}`,
    `12;${colors.cursor}`,
    ...colors.ansi.map((color, index) => `4;${index};${color}`),
  ];

  return `export -n PS1 PROMPT_COMMAND; printf '${osc.map((each) => `\\e]${each}\\a`).join("")}\\e[H\\e[2J\\e[3J'; history -c`;
};

const escaped = (text: string) => text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");

/**
 * Whether `text` is on the screen, leaving out the line a command was typed on,
 * which may wrap.
 */
export const onScreen = (
  screen: string,
  text: string,
  typed: string | undefined,
) => {
  let lines = screen.replaceAll("\n", "\0");

  if (typed !== undefined) {
    const echo = `$ ${typed}`.split("").map(escaped).join("\\0?");

    lines = lines.replace(new RegExp(echo, "g"), "");
  }

  return lines.split("\0").some((line) => line.includes(text));
};

export const recordTerminal = async (
  demo: TerminalDemo,
  options: {
    readonly root: string;
    readonly parts: string;
    /** Where the terminal's picture goes when something fails. */
    readonly failure: string;
    readonly termctrl: string;
    readonly colors: TerminalColors;
    readonly font: string;
    /** termctrl's environment, where it finds the font. */
    readonly env: NodeJS.ProcessEnv;
  },
): Promise<Take> => {
  const { cols, rows, setup } = demo.terminal;
  const cell = cellsFor(cols, rows);
  const { termctrl, env } = options;
  const dir = await mkdtemp(join(tmpdir(), "gw-demo-"));
  const work = join(dir, "work");
  const done = join(dir, "done");
  const recording = join(dir, "demo.termctrl");
  const name = `gw-demo-${process.pid}-${Date.now().toString(36)}`;

  // Ctrl+C stops the recording before its folder goes.
  const release = hold(async () => {
    await run([termctrl, "stop", name]);
    await rm(dir, { recursive: true, force: true });
  });

  const drawing = [
    "--cell-width",
    String(cell.width),
    "--cell-height",
    String(cell.height),
  ];

  let started = false;

  const control = async (...args: string[]) =>
    (
      await must(`termctrl ${args[0]}`, [termctrl, ...args], { env })
    ).stdout.toString();

  const screen = () => control("show", name);

  /** The exit status of each command the shell has finished. */
  const statuses = async () =>
    (await Bun.file(done).exists())
      ? (await Bun.file(done).text()).split("\n").slice(0, -1).map(Number)
      : [];

  /** A program started with `until`, and the prompts seen before it. */
  let open:
    | { readonly command: string; readonly before: number; fails: boolean }
    | undefined;

  const judge = (
    status: number,
    command: string,
    fails: boolean,
    where: string,
  ) => {
    if (status !== 0 && !fails) {
      throw new Error(
        `${where}: "${command}" failed with exit status ${status}; if it's meant to, say "fails: true" on run`,
      );
    }

    if (status === 0 && fails) {
      throw new Error(
        `${where}: "${command}" was meant to fail, and succeeded`,
      );
    }
  };

  const closed = async (where: string) => {
    if (open === undefined) return;

    const status = (await statuses())[open.before];

    if (status === undefined) return;

    const { command, fails } = open;

    open = undefined;
    judge(status, command, fails, where);
  };

  const waitFor = async (
    where: string,
    what: string,
    test: () => Promise<boolean>,
  ) => {
    const until = Date.now() + limit;

    while (!(await test())) {
      if (Date.now() > until) {
        throw new Error(
          `${where}: waiting for ${what}, still not there after ${limit / 1000} s`,
        );
      }

      await sleep(0.05);
    }
  };

  /** Until the screen stops changing, for 3 seconds at most. */
  const settle = async () => {
    const until = Date.now() + 3000;
    let last = await screen();

    for (;;) {
      await sleep(0.2);

      const now = await screen();

      if (now === last || Date.now() > until) return;

      last = now;
    }
  };

  const send = (...input: string[]) => control("send", name, ...input);

  const typing = (text: string) =>
    control("send", name, "--pace-ms", "40", `text:${text}`);

  try {
    await makeHome(dir);
    await mkdir(work);

    if (setup !== undefined) {
      const script = resolve(options.root, setup);

      if (!(await Bun.file(script).exists())) {
        throw new Error(`terminal: setup: there's no file at ${setup}`);
      }

      const plain = shellEnv(dir);

      // Never filmed, so it may also use the person's own programs.
      const ran = await run(["bash", script], {
        cwd: work,
        env: { ...plain, PATH: `${plain.PATH}:${process.env["PATH"] ?? ""}` },
        limit: limit / 1000,
      });

      if (ran.code !== 0) {
        throw new Error(
          `terminal: setup: ${setup} failed:\n${`${ran.stderr}\n${ran.stdout.toString()}`.trim().slice(-2_000)}`,
        );
      }
    }

    const wrap = await asDemo(dir);
    const shell = shellCommand(dir, done);

    if (wrap === undefined) {
      console.warn(
        "terminal: your real user and host names can show in the recording: hiding them takes Linux user namespaces, unshare and hostname",
      );
    }

    await control(
      "start",
      name,
      "--cols",
      String(cols),
      "--rows",
      String(rows),
      ...drawing,
      "--host",
      "opentui",
      "--cwd",
      work,
      "--record",
      recording,
      "--",
      ...(wrap?.(shell) ?? shell),
    );
    started = true;

    const prompted = async (count: number) =>
      (await statuses()).length >= count;

    await waitFor("terminal", "Bash to start", () => prompted(1));
    await send(`text:${dress(options.colors)}`, "enter");
    await waitFor("terminal", "Bash to start", () => prompted(2));
    await settle();

    let marks = 0;

    const mark = async () => {
      const marker = `m${marks++}`;

      await control("mark", name, marker);

      return marker;
    };

    const start = await mark();
    let end = start;
    let typed: string | undefined;

    const shows = async (text: string) => onScreen(await screen(), text, typed);

    const presses: { step: number; marker: string; key: string }[] = [];
    const steps: { id: string; start: string; end: string }[] = [];

    const perform = async (
      action: TerminalAction,
      where: string,
      step: number,
    ) => {
      switch (action.kind) {
        case "run": {
          await closed(where);

          if (open !== undefined) {
            throw new Error(
              `${where}: "${open.command}" is still open; close it before another run`,
            );
          }

          const { command, until, fails } = action;
          const before = (await statuses()).length;

          typed = command;
          await typing(command);
          await sleep(0.3);
          await send("enter");

          if (until === undefined) {
            await waitFor(where, "the prompt to come back", () =>
              prompted(before + 1),
            );
            judge((await statuses())[before] ?? 0, command, fails, where);

            return;
          }

          open = { command, before, fails };

          await waitFor(where, `"${until}" on the screen`, async () => {
            if (await shows(until)) return true;

            await closed(where);

            if (open !== undefined) return false;

            await sleep(0.1);

            if (await shows(until)) return true;

            throw new Error(
              `${where}: "${command}" ended without showing "${until}"`,
            );
          });
          await settle();

          return;
        }

        case "type":
          await typing(action.text);
          // Long enough to read before what comes next takes it away.
          await sleep(0.6);

          return;

        case "keys":
          for (const { key, input } of action.keys) {
            if (action.show) {
              presses.push({ step, marker: await mark(), key });
            }

            await send(input);
            await sleep(0.5);
          }

          return;

        case "wait":
          await waitFor(where, `"${action.text}" on the screen`, async () => {
            await closed(where);

            return shows(action.text);
          });
          await settle();
      }
    };

    for (const [index, step] of demo.steps.entries()) {
      const from = index === 0 ? start : await mark();

      await sleep(0.4);

      for (const [at, action] of step.do.entries()) {
        const where = `step "${step.id}", do ${at + 1}`;

        await perform(action, where, index);
        await closed(where);
      }

      await sleep(step.hold);
      await closed(`step "${step.id}"`);
      end = await mark();
      steps.push({ id: step.id, start: from, end });
    }

    await control("stop", name);
    started = false;

    // A line for each marker: its time in milliseconds, then its name.
    const times = new Map(
      (await control("markers", recording))
        .trim()
        .split("\n")
        .map((line) => {
          const [ms, marker = ""] = line.trim().split(/\s+/);

          return [marker, Number(ms) / 1000] as const;
        }),
    );

    const zero = times.get(start) ?? 0;
    const at = (marker: string) => (times.get(marker) ?? zero) - zero;
    const duration = at(end);

    const notes: StepMark[] = steps.map((step, index) => ({
      id: step.id,
      start: at(step.start),
      end: at(step.end),
      presses: [],
      keys: presses.flatMap((press) =>
        press.step === index ? [{ t: at(press.marker), key: press.key }] : [],
      ),
    }));

    const plan = join(dir, "plan.json");
    const drawn = join(dir, "terminal.mp4");
    const video = join(options.parts, "terminal.mp4");
    const width = cols * cell.width;
    const height = rows * cell.height;

    await Bun.write(
      plan,
      JSON.stringify({ clips: [{ from: start, to: end }] }),
    );
    await control(
      "video",
      recording,
      "--edit",
      plan,
      "--tail-ms",
      "0",
      "--fps",
      "30",
      "--pixel-ratio",
      "1",
      "--padding",
      String(edge),
      ...drawing,
      "--font-family",
      options.font,
      "--out",
      drawn,
    );
    await must("Cutting the terminal's recording", [
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-i",
      drawn,
      "-vf",
      // termctrl's video says nothing of its colors, which are ffmpeg's BT.601,
      // and a YUV to YUV scale keeps them, so it goes by way of RGB, rounded
      // closely so the terminal's background meets the panel's.
      `crop=${width}:${height}:${edge}:${edge},scale=in_color_matrix=bt601:in_range=tv:${exact},format=gbrp,tpad=stop_mode=clone:stop_duration=1,fps=30,scale=out_color_matrix=bt709:out_range=tv:${exact},format=yuv420p`,
      "-c:v",
      "libx264",
      "-crf",
      "10",
      "-colorspace",
      "bt709",
      "-color_primaries",
      "bt709",
      "-color_trc",
      "bt709",
      "-t",
      duration.toFixed(3),
      video,
    ]);

    return {
      id: "terminal",
      view: "terminal",
      video,
      width,
      height,
      duration,
      touch: false,
      background: [{ at: 0, color: options.colors.background }],
      pointer: [],
      steps: notes,
    };
  } catch (error) {
    if (!started) throw error;

    const pictured = await run(
      [
        termctrl,
        "save",
        name,
        "--format",
        "png",
        ...drawing,
        "--font-family",
        options.font,
        "--out",
        options.failure,
      ],
      { env },
    );

    const said = error instanceof Error ? error.message : String(error);

    throw new Error(
      `${said}${pictured.code === 0 ? `\nA picture of the terminal then: ${options.failure}` : ""}`,
      { cause: error },
    );
  } finally {
    if (started) await run([termctrl, "stop", name]);

    await rm(dir, { recursive: true, force: true });
    release();
  }
};
