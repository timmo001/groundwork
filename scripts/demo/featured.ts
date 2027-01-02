#!/usr/bin/env bun
/**
 * Films the featured clip: one theme change, Tokyo Night to Catppuccin Latte,
 * on a website, in a terminal and in an Android app, with the desktop panel's
 * part taken as a file.
 *
 *   scripts/demo/featured.ts                  clip.mp4 and marks.json in $GW_DEMO_TAKE
 *   scripts/demo/featured.ts film <part>...   films parts again: web, terminal, phone,
 *                                             web-portrait or terminal-portrait
 *   scripts/demo/featured.ts loops            the two silent loops; the upright one
 *                                             has its own website and terminal takes
 *
 * Parts are kept in docs/demos/.out/featured/ and only filmed when missing.
 * The panel's part is panel.mp4 there, up to 1600x800, with an optional
 * panel.json of `presses` in its own pixels; it's used when the demo file has
 * a `desktop` step, and scripts/demo/featured-panel.ts films it. Needs ffmpeg,
 * Chromium, termctrl, and for the phone the groundwork emulator
 * (`mise run android:setup`).
 */
import { $ } from "bun";
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

import { chromium } from "../../docs/node_modules/playwright/index.js";
import {
  pointerArrow,
  pressRing,
} from "../../packages/pages/src/demo-cards.ts";
import {
  asDemo,
  makeHome,
  shellEnv,
} from "../../packages/pages/src/demo-terminal.ts";

const root = join(import.meta.dir, "..", "..");
const out = join(root, "docs/demos/.out/featured");
const demoFile = join(root, "docs/demos/groundwork.demo.yml");

const fps = 30;
const stage = { width: 1760, height: 840 };
/** The parts' seconds in a 19.2 s clip: less its title and end cards. */
const parts = 14.6;
/** The least a part shows its new theme, and the longest the parts can grow. */
const held = 1.3;
const longest = 17.4;
/** The wait kept before a part's first move, and between one move and the next. */
const lead = 0.8;
const still = 0.2;
/** How long the fade over a range left out takes. */
const seam = 6 / fps;
const backdrop = "0x1f2226";
const from = "tokyo-night";

interface Press {
  readonly t: number;
  readonly x: number;
  readonly y: number;
}

/** A range of a take in its own seconds; a `spare` one goes when there's no room. */
type Segment = readonly [start: number, end: number, spare?: "spare"];

interface Take {
  readonly width: number;
  readonly height: number;
  /** The ranges of the take to keep. */
  readonly keep?: readonly Segment[];
  /** A range to fade into from the one before, where the cut would jump. */
  readonly fadeInto?: number;
  readonly presses: readonly Press[];
  readonly keys?: readonly { readonly t: number; readonly key: string }[];
}

const executablePath =
  process.env.CHROMIUM_PATH ?? Bun.which("chromium") ?? undefined;

const encode = [
  "-an",
  "-c:v",
  "libx264",
  "-crf",
  "14",
  "-pix_fmt",
  "yuv420p",
  "-colorspace",
  "bt709",
  "-color_primaries",
  "bt709",
  "-color_trc",
  "bt709",
];
const toVideo =
  "scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p," +
  // Scaling drops the primaries and transfer, so they're said again.
  "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv";

const save = (name: string, take: Take) =>
  Bun.write(join(out, `${name}.json`), `${JSON.stringify(take, null, 2)}\n`);

/**
 * The times the picture changes, to find stutters and when a tap took effect.
 * `share` is how much of the picture has to change.
 */
const changes = async (video: string, share = 0.001) => {
  const width = 270;
  const probe =
    await $`ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 ${video}`.text();
  const [w = 1, h = 1] = probe.trim().split(",").map(Number);
  const height = 2 * Math.round((h * width) / w / 2);
  const raw = new Uint8Array(
    await $`ffmpeg -v error -i ${video} -vf ${`fps=60,scale=${width}:${height},format=gray`} -f rawvideo -`.arrayBuffer(),
  );
  const size = width * height;
  const found: number[] = [];

  for (let frame = 1; frame * size < raw.length; frame++) {
    let moved = 0;

    for (let i = 0; i < size; i++) {
      if (Math.abs(raw[frame * size + i]! - raw[(frame - 1) * size + i]!) > 6)
        moved++;
    }

    if (moved > size * share) found.push(frame / 60);
  }

  return found;
};

/** Says how often the picture changed in each burst of movement. */
const report = async (name: string, video: string) => {
  const times = await changes(video);
  const bursts: number[][] = [];

  for (const t of times) {
    const last = bursts.at(-1);

    if (last && t - last.at(-1)! < 0.4) last.push(t);
    else bursts.push([t]);
  }

  for (const burst of bursts.filter((each) => each.length > 2)) {
    const length = burst.at(-1)! - burst[0]!;
    const gap = Math.max(...burst.slice(1).map((t, i) => t - burst[i]!));

    console.log(
      `${name} ${burst[0]!.toFixed(2)} s: ${((burst.length - 1) / length).toFixed(0)} frames a second, longest gap ${(gap * 1000).toFixed(0)} ms`,
    );
  }
};

/**
 * Films the web demo in a window of `viewport`, drawn at `density`. The theme
 * list opens as a menu from 600 wide and 500 high, and as a sheet below that.
 */
const filmWeb = async (
  name: string,
  viewport: { width: number; height: number },
  density: number,
) => {
  const size = {
    width: viewport.width * density,
    height: viewport.height * density,
  };

  await $`bun scripts/demo-embed.ts`.cwd(join(root, "docs")).quiet();

  const site = join(root, "docs/public/embeds/demo");
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname;

      return new Response(
        Bun.file(join(site, path === "/" ? "index.html" : path)),
      );
    },
  });
  const frames = join(out, `${name}-frames`);

  await rm(frames, { recursive: true, force: true });
  await mkdir(frames, { recursive: true });

  const browser = await chromium.launch({
    executablePath,
    // Drawn on the graphics card, so a busy processor costs fewer frames.
    args: ["--enable-gpu", "--use-angle=gl-egl", "--ignore-gpu-blocklist"],
  });

  try {
    const page = await browser.newPage({
      viewport,
      deviceScaleFactor: density,
      colorScheme: "dark",
    });

    await page.addInitScript((theme) => {
      if (sessionStorage.getItem("seeded")) return;
      localStorage.setItem("groundwork-demo:theme:id", theme);
      localStorage.setItem("groundwork-demo:theme:mode", "dark");
      sessionStorage.setItem("seeded", "1");
    }, from);
    await page.goto(server.url.href);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);

    const session = await page.context().newCDPSession(page);
    const shots: { t: number; file: string }[] = [];

    session.on("Page.screencastFrame", (frame) => {
      const file = join(frames, `${String(shots.length).padStart(5, "0")}.jpg`);

      shots.push({ t: frame.metadata.timestamp ?? 0, file });
      void Bun.write(file, Buffer.from(frame.data, "base64"));
      void session.send("Page.screencastFrameAck", {
        sessionId: frame.sessionId,
      });
    });

    // The pointer is drawn into the page, so it leaves with the website's part.
    // 56 pixels of the take, like the pointer the clips draw; its tip is at
    // 5, 2.5 of its 28 unit box.
    await page.evaluate(
      ({ arrow, side }) => {
        const cursor = document.createElement("div");
        const tip = { x: (5 * side) / 28, y: (2.5 * side) / 28 };

        cursor.id = "film-pointer";
        cursor.popover = "manual";
        cursor.innerHTML = arrow.replace(
          'width="56" height="56"',
          `width="${side}" height="${side}"`,
        );
        cursor.style.cssText = `position:fixed;inset:auto;left:0;top:0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;width:${side}px;height:${side}px;transform-origin:${tip.x}px ${tip.y}px`;
        document.body.append(cursor);
        cursor.showPopover();
        addEventListener(
          "mousemove",
          (event) =>
            (cursor.style.translate = `${event.clientX - tip.x}px ${event.clientY - tip.y}px`),
          true,
        );
        addEventListener(
          "mousedown",
          () => (cursor.style.scale = "0.85"),
          true,
        );
        addEventListener("mouseup", () => (cursor.style.scale = "1"), true);
      },
      { arrow: pointerArrow, side: 56 / density },
    );

    const presses: Press[] = [];
    const rest = { x: viewport.width * 0.65, y: viewport.height * 0.75 };
    let at = rest;
    let zero = 0;
    const now = () => Date.now() / 1000 - zero;

    const moveTo = async (x: number, y: number, seconds: number) => {
      const start = { ...at };
      const began = performance.now();

      for (;;) {
        const share = Math.min(
          1,
          (performance.now() - began) / (seconds * 1000),
        );
        const eased =
          share < 0.5 ? 2 * share * share : 1 - (-2 * share + 2) ** 2 / 2;

        at = {
          x: start.x + (x - start.x) * eased,
          y: start.y + (y - start.y) * eased,
        };
        await page.mouse.move(at.x, at.y);

        if (share === 1) return;

        await Bun.sleep(16);
      }
    };
    const click = async () => {
      presses.push({ t: now(), x: at.x * density, y: at.y * density });
      await page.mouse.down();
      await Bun.sleep(70);
      await page.mouse.up();
    };
    const option = (theme: string) =>
      page.locator(`[data-key="option:${theme}"]`).first();
    /** Where the pointer goes on a theme's row, near its name. */
    const onOption = async (theme: string) => {
      const box = await option(theme).boundingBox();

      if (!box) throw new Error(`${theme} isn't in the theme list`);

      return [
        box.x + Math.min(box.width / 2, 150),
        box.y + box.height / 2,
      ] as const;
    };
    /** Whether the whole row is in sight, not scrolled out of the list. */
    const seen = (theme: string) =>
      option(theme).evaluate((row) => {
        const box = row.getBoundingClientRect();
        const tree = row.getRootNode() as Document | ShadowRoot;

        return [box.top + 2, box.bottom - 2].every((y) =>
          row.contains(tree.elementFromPoint(box.x + box.width / 2, y)),
        );
      });

    await page.mouse.move(at.x, at.y);
    await session.send("Page.startScreencast", {
      format: "jpeg",
      quality: 95,
      maxWidth: size.width,
      maxHeight: size.height,
    });
    zero = Date.now() / 1000;
    await Bun.sleep(200);

    const trigger = await page
      .getByRole("button", { name: /^Theme / })
      .boundingBox();

    if (!trigger) throw new Error("The theme picker isn't on the page");

    await moveTo(
      trigger.x + trigger.width / 2,
      trigger.y + trigger.height / 2,
      0.45,
    );
    await click();
    // Shown again, so it's above the picker that just opened.
    await page.evaluate(() => {
      const cursor = document.getElementById("film-pointer")!;

      cursor.hidePopover();
      cursor.showPopover();
    });
    await Bun.sleep(450);
    await moveTo(...(await onOption(from)), 0.3);

    // Latte is above the theme in use, out of sight in a short list.
    for (let step = 0; step < 30 && !(await seen("catppuccin-latte")); step++) {
      await page.mouse.wheel(0, -15);
      await Bun.sleep(30);
    }

    await Bun.sleep(250);
    await moveTo(...(await onOption("catppuccin-latte")), 0.3);
    await click();
    await Bun.sleep(400);
    await moveTo(rest.x, rest.y, 0.5);
    await Bun.sleep(2600);
    await session.send("Page.stopScreencast");
    await Bun.sleep(300);

    const list = shots
      .map((shot, index) => {
        const next = shots[index + 1]?.t ?? zero + now();
        const start = index === 0 ? zero : shot.t;

        return `file '${shot.file}'\nduration ${Math.max(0.001, next - start).toFixed(4)}\n`;
      })
      .join("");

    await Bun.write(
      join(frames, "list.txt"),
      `${list}file '${shots.at(-1)!.file}'\n`,
    );
    await $`ffmpeg -v error -y -f concat -safe 0 -i ${join(frames, "list.txt")} -vf ${`fps=${fps},scale=${size.width}:${size.height}:in_color_matrix=bt601:in_range=pc,format=gbrp,${toVideo}`} ${encode} ${join(out, `${name}.mp4`)}`;
    await save(name, { ...size, presses });
    await rm(frames, { recursive: true, force: true });
  } finally {
    await browser.close();
    server.stop(true);
  }

  await report(name, join(out, `${name}.mp4`));
};

/** The ranges where the picture is one flat color, as a redraw leaves it. */
const blanks = async (video: string) => {
  const raw = new Uint8Array(
    await $`ffmpeg -v error -i ${video} -vf ${`fps=${fps},scale=64:54,format=gray`} -f rawvideo -`.arrayBuffer(),
  );
  const size = 64 * 54;
  const found: [number, number][] = [];

  for (let frame = 0; frame * size < raw.length; frame++) {
    const picture = raw.subarray(frame * size, (frame + 1) * size);

    if (picture.some((value) => Math.abs(value - picture[0]!) > 6)) continue;

    const last = found.at(-1);

    if (last && Math.round(last[1] * fps) === frame)
      last[1] = (frame + 1) / fps;
    else found.push([frame / fps, (frame + 1) / fps]);
  }

  return found;
};

const filmTerminal = async (
  part: string,
  cell: { width: number; height: number; cols: number; rows: number },
) => {
  const take = {
    width: cell.cols * cell.width,
    height: cell.rows * cell.height,
  };
  const work = join(out, "terminal-home");

  await rm(work, { recursive: true, force: true });
  await mkdir(work, { recursive: true });
  await makeHome(work);

  const env = shellEnv(work);

  await Bun.write(
    `${env.HOME}/.config/tui-menu/theme.json`,
    `{"theme":"${from}","mode":"dark"}\n`,
  );

  // A user and a host named demo, so nothing on screen can name this machine.
  const wrap = await asDemo(work);

  if (!wrap) throw new Error("This machine can't make a user namespace");

  const command = wrap([
    "env",
    "-i",
    ...Object.entries(env).map(([name, value]) => `${name}=${value}`),
    process.execPath,
    "run",
    "src/index.ts",
  ]);
  const size = [
    "--cell-width",
    String(cell.width),
    "--cell-height",
    String(cell.height),
  ];
  const name = `featured-${process.pid}`;
  const recording = join(work, "take.termctrl");
  const screen = () => $`termctrl show ${name}`.text();
  const row = async (text: string) => {
    const index = (await screen())
      .split("\n")
      .findIndex((line) => line.includes(text));

    if (index < 0) throw new Error(`"${text}" isn't on the terminal`);

    return index;
  };
  const presses: { marker: string; x: number; y: number }[] = [];
  const keys: { marker: string; key: string }[] = [];
  const press = async (key: string, input: string) => {
    const marker = `key${keys.length}`;

    keys.push({ marker, key });
    await $`termctrl mark ${name} ${marker}`.quiet();
    await $`termctrl send ${name} ${input}`.quiet();
  };

  await $`termctrl start ${name} --cols ${cell.cols} --rows ${cell.rows} ${size} --host opentui --record ${recording} --cwd ${join(root, "templates/tui-menu")} -- ${command}`.quiet();

  try {
    await $`termctrl wait ${name} Updates`.quiet();
    await Bun.sleep(1500);
    await $`termctrl mark ${name} begin`.quiet();
    await Bun.sleep(600);

    const theme = await row("  Theme");

    presses.push({
      marker: "open",
      x: 9.5 * cell.width,
      y: (theme + 0.5) * cell.height,
    });
    await $`termctrl mark ${name} open`.quiet();
    await $`termctrl mouse ${name} click 9 ${theme}`.quiet();
    await Bun.sleep(600);

    for (let step = 0; step < 7; step++) {
      await press("ArrowDown", "down");
      await Bun.sleep(90);
    }

    await Bun.sleep(250);

    const chosen = await row("▶ Catppuccin Latte");
    const column = (await screen()).split("\n")[chosen]!.indexOf("▶");

    presses.push({
      marker: `key${keys.length}`,
      x: (column + 8) * cell.width,
      y: (chosen + 0.5) * cell.height,
    });
    await press("Enter", "enter");
    await Bun.sleep(3000);
    await $`termctrl mark ${name} end`.quiet();

    const times = new Map(
      (await $`termctrl markers ${recording}`.text())
        .trim()
        .split("\n")
        .map((line) => {
          const [ms, marker = ""] = line.trim().split(/\s+/);

          return [marker, Number(ms) / 1000] as const;
        }),
    );
    const at = (marker: string) => times.get(marker)! - times.get("begin")!;
    const plan = join(work, "plan.json");
    const drawn = join(work, "drawn.mp4");

    await Bun.write(
      plan,
      JSON.stringify({ clips: [{ from: "begin", to: "end" }] }),
    );
    await $`termctrl video ${recording} --edit ${plan} --tail-ms 0 --fps 60 --pixel-ratio 1 --padding 0 --hide-cursor ${size} --font-family ${"MesloLGM Nerd Font Mono"} --out ${drawn}`.quiet();
    // termctrl's video doesn't say its colors are BT.601.
    await $`ffmpeg -v error -y -i ${drawn} -vf ${`crop=${take.width}:${take.height}:0:0,scale=in_color_matrix=bt601:in_range=tv,format=gbrp,fps=${fps},${toVideo}`} ${encode} ${join(out, `${part}.mp4`)}`;
    // The menu clears before it redraws in the new colors; that's cut out.
    const cleared = await blanks(join(out, `${part}.mp4`));
    const keep = [0, ...cleared.flat(), 600];

    await save(part, {
      ...take,
      keep: Array.from({ length: keep.length / 2 }, (_, index): Segment => [
        keep[index * 2]!,
        keep[index * 2 + 1]!,
      ]),
      // Each ring is drawn just before the press, on what it presses.
      presses: presses.map(({ marker, x, y }) => ({
        t: at(marker) - 0.35,
        x,
        y,
      })),
      keys: keys.map(({ marker, key }) => ({ t: at(marker), key })),
    });
    console.log(
      `${part}: ${cleared.map(([a, b]) => `blank from ${a.toFixed(2)} to ${b.toFixed(2)} s`).join(", ") || "no blank frames"}`,
    );
  } finally {
    await $`termctrl stop ${name}`.quiet().nothrow();
  }

  await report(part, join(out, `${part}.mp4`));
};

const serial = "emulator-5580";
const app = "dev.timmo.groundwork.demo";

const filmPhone = async () => {
  const adb = (command: string) => $`adb -s ${serial} shell ${command}`.text();
  const running = (await $`adb devices`.text()).includes(serial);

  if (!running) {
    const emulator = [
      "emulator",
      "-avd",
      "groundwork",
      "-port",
      "5580",
      "-no-window",
      "-no-audio",
      "-no-boot-anim",
      "-no-snapshot",
      "-no-metrics",
    ];
    // A headless compositor gives the emulator the graphics card with no window.
    const command = Bun.which("gamescope")
      ? [
          "gamescope",
          "--backend",
          "headless",
          "--",
          ...emulator,
          "-gpu",
          "host",
        ]
      : emulator;

    Bun.spawn(command, { stdout: "ignore", stderr: "ignore" }).unref();
    await $`adb -s ${serial} wait-for-device`.quiet();

    while ((await adb("getprop sys.boot_completed")).trim() !== "1")
      await Bun.sleep(2000);
  }

  try {
    // Built and installed each time, so the app is the code as it is now.
    await $`mise run demo:android`
      .cwd(root)
      .env({ ...process.env, ANDROID_SERIAL: serial });

    await adb("cmd uimode night yes");
    await adb("wm density 520");
    await adb("settings put global sysui_demo_allowed 1");

    for (const extra of [
      "enter",
      "clock -e hhmm 1000",
      "battery -e level 100 -e plugged false",
      "network -e wifi show -e level 4 -e mobile hide",
      "notifications -e visible false",
    ]) {
      await adb(
        `am broadcast -a com.android.systemui.demo -e command ${extra}`,
      );
    }

    /** Runs JavaScript in the app's WebView. */
    const inPage = async <T>(expression: string): Promise<T> => {
      const pid = (await adb(`pidof ${app}`)).trim();

      await $`adb -s ${serial} forward tcp:9333 localabstract:webview_devtools_remote_${pid}`.quiet();

      const pages = (await (
        await fetch("http://127.0.0.1:9333/json")
      ).json()) as {
        type: string;
        webSocketDebuggerUrl: string;
      }[];
      const socket = new WebSocket(
        pages.find((page) => page.type === "page")!.webSocketDebuggerUrl,
      );

      await new Promise((resolve) => (socket.onopen = resolve));

      const value = await new Promise<T>((resolve) => {
        socket.onmessage = (event) =>
          resolve(JSON.parse(String(event.data)).result?.result?.value);
        socket.send(
          JSON.stringify({
            id: 1,
            method: "Runtime.evaluate",
            params: { expression, returnByValue: true },
          }),
        );
      });

      socket.close();

      return value;
    };
    /** The middle of the element with this text, in the screen's pixels. */
    const where = async (text: string) => {
      const point = await inPage<[number, number] | null>(`(() => {
        const found = [];
        const walk = (root) => {
          for (const el of root.querySelectorAll("*")) {
            if (el.shadowRoot) walk(el.shadowRoot);
            const label = (el.getAttribute("aria-label") || el.textContent || "").trim();
            if (label !== ${JSON.stringify(text)}) continue;
            const box = el.getBoundingClientRect();
            if (box.width < 2 || box.height < 2 || box.top < 0 || box.bottom > innerHeight) continue;
            found.push([box.width * box.height, (box.x + box.width / 2) * devicePixelRatio, (box.y + box.height / 2) * devicePixelRatio]);
          }
        };
        walk(document);
        found.sort((a, b) => a[0] - b[0]);
        return found[0] ? [Math.round(found[0][1]), Math.round(found[0][2])] : null;
      })()`);

      if (!point) throw new Error(`"${text}" isn't on the phone`);

      return point;
    };
    const open = async () => {
      await adb(`am start -S -n ${app}/.MainActivity`);
      await Bun.sleep(8000);
    };

    await open();
    // Reloaded, not restarted: WebView writes its storage to disk late.
    await inPage(
      `localStorage.setItem("groundwork-android:theme:id", "${from}"); localStorage.setItem("groundwork-android:theme:mode", "dark"); location.reload()`,
    );
    await Bun.sleep(6000);

    const [sampleX, sampleY] = await where("Sample app");

    await adb(`input tap ${sampleX} ${sampleY}`);
    await Bun.sleep(6000);

    if (
      (await inPage<string>(
        `document.documentElement.getAttribute("data-gw-theme")`,
      )) !== from
    ) {
      throw new Error(`The phone isn't on ${from}`);
    }

    const webm = join(out, "phone.webm");
    const taps: { sent: number; x: number; y: number }[] = [];
    const record = { width: 720, height: 1600 };

    await rm(webm, { force: true });
    await $`adb -s ${serial} emu screenrecord start --fps 60 --bit-rate 12M --size ${`${record.width}x${record.height}`} ${webm}`.quiet();

    const zero = performance.now();
    const tap = async (x: number, y: number) => {
      taps.push({ sent: (performance.now() - zero) / 1000, x, y });
      await adb(`input tap ${x} ${y}`);
    };

    await Bun.sleep(800);

    const [paletteX, paletteY] = await where("Theme");

    await tap(paletteX, paletteY);
    await Bun.sleep(1800);
    await tap(540, 1864);
    await Bun.sleep(1800);
    // A slow drag, so the list doesn't fling past Latte.
    const dragged = (performance.now() - zero) / 1000;

    await adb("input swipe 540 1500 540 2100 1000");
    await Bun.sleep(1500);

    const [latteX, latteY] = await where("Catppuccin Latte");

    await tap(latteX, latteY);
    await Bun.sleep(2000);

    const [closeX, closeY] = await where("Close");

    await tap(closeX, closeY);
    await Bun.sleep(2500);
    await $`adb -s ${serial} emu screenrecord stop`.quiet();

    // The emulator finishes writing after it answers.
    for (
      let tries = 0;
      (await $`ffprobe -v error ${webm}`.quiet().nothrow()).exitCode !== 0;
      tries++
    ) {
      if (tries === 90)
        throw new Error("The emulator didn't finish its recording");

      await Bun.sleep(1000);
    }

    if (
      (await inPage<string>(
        `localStorage.getItem("groundwork-android:theme:id")`,
      )) !== "catppuccin-latte"
    ) {
      throw new Error("The phone didn't end on Catppuccin Latte");
    }

    await $`ffmpeg -v error -y -i ${webm} -vf ${`fps=${fps},${toVideo}`} ${encode} ${join(out, "phone.mp4")}`;

    // A press's time is when the screen first moved after it was sent.
    const moved = await changes(webm);
    const began = (sent: number) =>
      (moved.find((t) => t > sent - 0.1) ?? sent) - 0.08;
    const taken = taps.map(({ sent }) => began(sent));
    const scale = record.width / 1080;
    const drag = began(dragged);
    // Only the moments around each press, without the waits between. Each ring
    // is drawn just before its press, and the last one stays on, so the whole
    // app is seen in its new colors.
    const ring = 0.3;
    const around = [
      [0.35, 0.45],
      [0.35, 0.45],
      [0.3, 0.45],
      [0.35, 1.75],
    ].map(([before, after], index): Segment => [
      Math.max(0, taken[index]! - before!),
      taken[index]! + after!,
    ]);

    await save("phone", {
      ...record,
      keep: [...around, [drag, drag + 1.05, "spare"] as Segment].toSorted(
        (a, b) => a[0] - b[0],
      ),
      presses: taps.map(({ x, y }, index) => ({
        t: taken[index]! - ring,
        x: x * scale,
        y: y * scale,
      })),
    });
    await report("phone", webm);
  } finally {
    await adb("wm density reset");

    if (!running) await $`adb -s ${serial} emu kill`.quiet();
  }
};

const films = {
  web: () => filmWeb("web", { width: 1100, height: 525 }, 1.6),
  "web-portrait": () =>
    filmWeb("web-portrait", { width: 600, height: 750 }, 1.8),
  terminal: () =>
    filmTerminal("terminal", { width: 15, height: 30, cols: 64, rows: 27 }),
  "terminal-portrait": () =>
    filmTerminal("terminal-portrait", {
      width: 20,
      height: 40,
      cols: 52,
      rows: 32,
    }),
  phone: filmPhone,
};

const film = async (names: readonly string[]) => {
  await mkdir(out, { recursive: true });
  await Bun.write(join(root, "docs/demos/.out/.gitignore"), "*\n");

  // One at a time: they're filmed in real time.
  for (const name of names) {
    const record = films[name as keyof typeof films];

    if (!record) throw new Error(`No part called ${name}`);

    await record();
  }
};

const ensure = async (names: readonly string[]) => {
  const missing: string[] = [];

  for (const name of names) {
    if (
      name !== "panel" &&
      !(await Bun.file(join(out, `${name}.json`)).exists())
    )
      missing.push(name);
  }

  await film(missing);
};

const load = async (
  name: string,
): Promise<Take & { readonly video: string }> => {
  const video = join(out, `${name}.mp4`);
  const json = Bun.file(join(out, `${name}.json`));

  if (!(await Bun.file(video).exists())) throw new Error(`${video} is missing`);

  if (name !== "panel") return { ...((await json.json()) as Take), video };

  const probe =
    await $`ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 ${video}`.text();
  const [width = 0, height = 0] = probe.trim().split(",").map(Number);
  const scale = Math.min(1, 1600 / width, 800 / height);
  const given = (await json.exists())
    ? ((await json.json()) as Partial<Take>)
    : {};

  return {
    video,
    width: 2 * Math.round((width * scale) / 2),
    height: 2 * Math.round((height * scale) / 2),
    presses: (given.presses ?? []).map(({ t, x, y }) => ({
      t,
      x: x * scale,
      y: y * scale,
    })),
  };
};

/** The take as it goes into a part of this length. */
const fit = <T extends Take>(take: T, seconds: number): T => {
  const length = take.keep?.reduce((sum, [a, b]) => sum + b - a, 0) ?? 0;
  const spare = take.keep?.findIndex(([, , each]) => each) ?? -1;

  return length < seconds + 1 / fps || spare < 0
    ? take
    : {
        ...take,
        keep: take.keep!.filter(([, , each]) => !each),
        // What's on each side of the part left out doesn't match.
        fadeInto: spare,
      };
};

/** The seconds of a part's own timeline that a time in its take lands on. */
const onPart = (take: Take, t: number) => {
  let before = 0;

  for (const [start, end] of take.keep ?? [[0, Infinity] as const]) {
    if (t < end) return before + Math.max(0, t - start);

    before += end - start;
  }

  return before;
};

/** Writes one part `seconds` long, placed on the backdrop at a canvas's size. */
const place = async (
  take: Take & { readonly video: string },
  seconds: number,
  canvas: { width: number; height: number },
  window: { width: number; height: number },
  file: string,
) => {
  const keep = take.keep;
  const pick = (ranges: readonly Segment[]) =>
    `select='${ranges.map(([a, b]) => `gte(t,${a.toFixed(3)})*lt(t,${b.toFixed(3)})`).join("+")}',setpts=N/${fps}/TB,fps=${fps}`;
  let cut = keep ? `${pick(keep)},` : "";

  if (keep && take.fadeInto) {
    const before = keep.slice(0, take.fadeInto);
    const [start, end] = before.at(-1)!;
    const length = before.reduce((sum, [a, b]) => sum + b - a, 0);
    // The range before runs on for the length of the fade, so no time is lost.
    cut =
      `split[p][q];[p]${pick([...before.slice(0, -1), [start, end + seam]])}[a];` +
      `[q]${pick(keep.slice(take.fadeInto))}[b];` +
      `[a][b]xfade=transition=fade:duration=${seam}:offset=${length.toFixed(3)},`;
  }

  const x = Math.round((canvas.width - window.width) / 2);
  const y = Math.round((canvas.height - window.height) / 2);
  const frames = Math.round(seconds * fps);

  await $`ffmpeg -v error -y -i ${take.video} -filter_complex ${
    `color=c=${backdrop}:s=${canvas.width}x${canvas.height}:r=${fps}[back];` +
    `[0:v]fps=${fps},${cut}scale=${window.width}:${window.height}:flags=lanczos,tpad=stop_mode=clone:stop_duration=${seconds}[part];` +
    `[back][part]overlay=${x}:${y}:shortest=1,${toVideo}`
  } -frames:v ${frames} ${encode} ${file}`;

  return { x, y, scale: window.width / take.width };
};

/**
 * Cuts short the waits before a take's new theme is on screen, but never the
 * one between a press or key and what it does. `shown` is when that is, in the
 * take's seconds: the last time much of the picture changes.
 */
const trim = async <T extends Take & { readonly video: string }>(take: T) => {
  const shown = (await changes(take.video, 0.25)).at(-1);

  if (shown === undefined) throw new Error(`${take.video} never changes theme`);

  const acts = [...take.presses, ...(take.keys ?? [])].map(({ t }) => t);
  const moves = [...(await changes(take.video, 0.0001)), ...acts]
    .filter((t) => t <= shown)
    .sort((a, b) => a - b);
  let keep: readonly Segment[] = take.keep ?? [[0, 600]];

  for (const [index, to] of moves.entries()) {
    const from = moves[index - 1] ?? 0;
    const room = index === 0 ? lead : still;

    if (to - from <= room || (index > 0 && acts.includes(from))) continue;

    const start = index === 0 ? 0 : from + room / 2;
    const end = to - (index === 0 ? room : room / 2);

    keep = keep.flatMap(([a, b, spare]) =>
      [
        [a, Math.min(b, start)] as const,
        [Math.max(a, end), b] as const,
      ].flatMap(([c, d]): Segment[] =>
        d > c ? [spare ? [c, d, spare] : [c, d]] : [],
      ),
    );
  }

  // Where a spare range goes, the fade into the next one is over before it
  // starts, as that may be on a press.
  const spare = keep.findLastIndex(([, , each]) => each);

  if (spare >= 0)
    keep = keep.map((range, index): Segment =>
      index === spare + 1 ? [range[0] - seam, range[1]] : range,
    );

  return { ...take, keep, shown };
};

const make = async () => {
  const dir = process.env.GW_DEMO_TAKE;

  if (!dir) throw new Error("GW_DEMO_TAKE names the folder the clip goes in");

  const demo = Bun.YAML.parse(await Bun.file(demoFile).text()) as {
    steps: { id: string }[];
  };
  const names = demo.steps.map((step) =>
    step.id === "desktop" ? "panel" : step.id === "website" ? "web" : step.id,
  );

  await ensure(names);
  await mkdir(dir, { recursive: true });

  // Every part shows its new theme for the same time, after its own way there.
  const takes = await Promise.all(
    names.map(async (name) => trim(await load(name))),
  );
  const ways = takes.map((take) => onPart(fit(take, 0), take.shown));
  const way = ways.reduce((sum, each) => sum + each, 0);
  const length = Math.max(parts, way + held * names.length);

  if (length > longest)
    throw new Error(`The parts need ${length.toFixed(1)} s, over ${longest} s`);

  const share = (length - way) / names.length;
  /** The frame a part starts on. */
  const edge = (index: number) =>
    Math.round(
      ways.slice(0, index).reduce((sum, each) => sum + each + share, 0) * fps,
    );
  const steps: { id: string; start: number; end: number }[] = [];
  const clicks: Press[] = [];
  const keys: { t: number; key: string }[] = [];
  const files: string[] = [];

  for (const [index, name] of names.entries()) {
    const start = edge(index) / fps;
    const seconds = (edge(index + 1) - edge(index)) / fps;
    const take = fit(takes[index]!, seconds);
    const file = join(dir, `${name}.mp4`);

    console.log(
      `${name}: ${seconds.toFixed(2)} s, the new theme for ${(seconds - onPart(take, take.shown)).toFixed(2)} s`,
    );
    // A part is shrunk to the stage, never grown.
    const shrink = Math.min(
      1,
      stage.width / take.width,
      stage.height / take.height,
    );
    const window = {
      width: Math.round(take.width * shrink),
      height: Math.round(take.height * shrink),
    };
    const { x, y, scale } = await place(take, seconds, stage, window, file);
    const on = <T extends { t: number }>(events: readonly T[]) =>
      events
        .map((event) => ({ ...event, t: onPart(take, event.t) }))
        .filter((event) => event.t < seconds - 0.05)
        .map((event) => ({ ...event, t: start + event.t }));

    clicks.push(
      ...on(take.presses).map((press) => ({
        t: press.t,
        x: x + press.x * scale,
        y: y + press.y * scale,
      })),
    );
    keys.push(...on(take.keys ?? []));
    steps.push({ id: demo.steps[index]!.id, start, end: start + seconds });
    files.push(file);
  }

  // Joined by re-encoding, as copied streams can lose their times at a seam.
  await $`ffmpeg -v error -y ${files.flatMap((file) => ["-i", file])} -filter_complex ${`concat=n=${files.length}:v=1:a=0,${toVideo}`} ${encode} ${join(dir, "clip.mp4")}`;
  await Promise.all(files.map((file) => rm(file)));
  await Bun.write(
    join(dir, "marks.json"),
    `${JSON.stringify({ version: 1, steps, clicks, keys }, null, 2)}\n`,
  );
};

/** A ring where each press lands, as the clip's own rings aren't in the takes. */
const ringed = async (
  video: string,
  presses: readonly Press[],
  file: string,
) => {
  const ring = join(out, "ring.png");
  const browser = await chromium.launch({ executablePath });

  try {
    const page = await browser.newPage({
      viewport: { width: 72, height: 72 },
    });

    await page.setContent(`<style>body{margin:0}</style>${pressRing}`);
    await page.screenshot({ path: ring, omitBackground: true });
  } finally {
    await browser.close();
  }

  const overlays = presses
    .map(
      ({ t, x, y }, index) =>
        `[${index === 0 ? "0:v" : `v${index}`}][1:v]overlay=${Math.round(x - 36)}:${Math.round(y - 36)}:enable='between(t,${t.toFixed(3)},${(t + 0.35).toFixed(3)})'[v${index + 1}]`,
    )
    .join(";");

  if (presses.length === 0) await $`cp ${video} ${file}`;
  else {
    await $`ffmpeg -v error -y -i ${video} -i ${ring} -filter_complex ${`${overlays};[v${presses.length}]${toVideo}[out]`} -map [out] ${encode} ${file}`;
  }
};

const loops = async () => {
  const fade = 0.4;
  // How long each part is before the next one covers it: the app has 14 frames
  // more than a third, which come off the terminal's wait at the end.
  const shown = [102 / fps, 88 / fps, 116 / fps] as const;
  // The website and the terminal are filmed again in upright windows.
  const shapes = [
    {
      name: "loop-16x9",
      width: 1920,
      height: 1080,
      parts: [
        ["web", { width: 1760, height: 840 }],
        ["terminal", { width: 1152, height: 972 }],
        ["phone", { width: 450, height: 1000 }],
      ],
    },
    {
      name: "loop-4x5",
      width: 1080,
      height: 1350,
      parts: [
        ["web-portrait", { width: 1080, height: 1350 }],
        ["terminal-portrait", { width: 1040, height: 1280 }],
        ["phone", { width: 576, height: 1280 }],
      ],
    },
  ] as const;

  await ensure([
    ...new Set(shapes.flatMap((loop) => loop.parts.map(([name]) => name))),
  ]);

  for (const loop of shapes) {
    const files: string[] = [];

    for (const [index, [name, window]] of loop.parts.entries()) {
      // Each part overlaps the next by a fade, the last one running into the
      // first.
      const each = shown[index]! + fade;
      const take = fit(await load(name), shown[index]!);
      const plain = join(out, `${loop.name}-${name}.plain.mp4`);
      const file = join(out, `${loop.name}-${name}.mp4`);
      const { x, y, scale } = await place(take, each, loop, window, plain);

      await ringed(
        plain,
        take.presses
          .map((press) => ({
            t: onPart(take, press.t),
            x: x + press.x * scale,
            y: y + press.y * scale,
          }))
          // None while one part is still fading into the other.
          .filter((press) => press.t >= fade && press.t < shown[index]!),
        file,
      );
      await rm(plain);
      files.push(file);
    }

    const [web, terminal, phone] = files as [string, string, string];
    const [first, second, third] = shown;

    // The first fade's worth of the web part goes to the end, so the file ends
    // on the frame before the one it starts on.
    await $`ffmpeg -v error -y -i ${web} -i ${terminal} -i ${phone} -i ${web} -filter_complex ${
      `[0:v]trim=start=${fade},setpts=PTS-STARTPTS[a];` +
      `[3:v]trim=end=${fade},setpts=PTS-STARTPTS[z];` +
      `[a][1:v]xfade=transition=fade:duration=${fade}:offset=${(first - fade).toFixed(3)}[b];` +
      `[b][2:v]xfade=transition=fade:duration=${fade}:offset=${(first + second - fade).toFixed(3)}[c];` +
      `[c][z]xfade=transition=fade:duration=${fade}:offset=${(first + second + third - fade).toFixed(3)},${toVideo}`
    } ${encode} -movflags +faststart ${join(out, `${loop.name}.mp4`)}`;
    await Promise.all(files.map((file) => rm(file)));
    console.log(join(out, `${loop.name}.mp4`));
  }

  await rm(join(out, "ring.png"), { force: true });
};

const [command, ...names] = process.argv.slice(2);

if (command === "film") await film(names);
else if (command === "loops") await loops();
else if (command === undefined) await make();
else
  throw new Error(
    `featured.ts [film <${Object.keys(films).join("|")}>... | loops]`,
  );
