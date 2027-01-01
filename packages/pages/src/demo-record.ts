/**
 * Records a demo's views from its built web page: the page's own controls,
 * really pressed, in headless Chromium with the outside network blocked. It
 * writes down when each step happened and where the pointer was, so nothing
 * drawn over the clip is timed by hand.
 *
 * @module
 */
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import type { Browser, Locator } from "playwright-core";

import type { Demo, DemoStep, DemoView } from "./demo-file.ts";
import { launchVideoBrowser } from "./video-browser.ts";

/** A box in the clip's own pixels. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly t: number;
  readonly x: number;
  readonly y: number;
  readonly down: boolean;
}

/** What happened, in seconds from the clip's first picture. */
export interface StepMark {
  readonly id: string;
  readonly start: number;
  readonly end: number;
  readonly presses: readonly { t: number; x: number; y: number }[];
  readonly keys: readonly { t: number; key: string }[];
  readonly highlight?: Box;
}

export interface Take {
  readonly view: string;
  readonly video: string;
  readonly width: number;
  readonly height: number;
  readonly duration: number;
  readonly touch: boolean;
  /** The clip's own color at its edge, for the panel around it. */
  readonly background: string;
  readonly pointer: readonly Point[];
  readonly steps: readonly StepMark[];
}

/** The most room a clip gets, so it's never scaled when it's placed. */
export const footageRoom = { width: 1760, height: 840 };

const even = (value: number) => Math.floor(value / 2) * 2;

const sleep = (seconds: number) => Bun.sleep(seconds * 1000);

const serve = (root: string) =>
  Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      const path = decodeURIComponent(new URL(request.url).pathname);

      for (const candidate of [path, `${path}/index.html`]) {
        const file = Bun.file(join(root, candidate));

        if (await file.exists()) return new Response(file);
      }

      return new Response("Not found", { status: 404 });
    },
  });

const open = async (
  browser: Browser,
  demo: Demo,
  view: DemoView,
  url: string,
  scale: number,
) => {
  const [width = 0, height = 0] = view.viewport.split("x").map(Number);

  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    colorScheme: demo.mode === "light" ? "light" : "dark",
    hasTouch: view.touch === true,
    isMobile: view.touch === true,
  });

  await context.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );

  const page = await context.newPage();

  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);

  const frame = page.locator(view.frame);

  await frame.waitFor();

  if (view.css !== undefined) await page.addStyleTag({ content: view.css });
  await frame.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await sleep(0.8);

  return { context, page, frame };
};

const boxOf = async (target: Locator) => {
  const box = await target.boundingBox();

  if (box === null) throw new Error(`Nothing to see at ${String(target)}`);

  return box;
};

const center = (box: Box, at: readonly [number, number] = [0.5, 0.5]) => ({
  x: box.x + box.width * at[0],
  y: box.y + box.height * at[1],
});

const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

/**
 * The color at a clip's lower left corner, as the clip has it, so the panel
 * around it is the same shade whatever the page paints behind the demo.
 */
const edgeColor = async (video: string, height: number) => {
  const ffmpeg = Bun.spawn(
    [
      "ffmpeg",
      "-v",
      "error",
      "-i",
      video,
      "-frames:v",
      "1",
      "-vf",
      `format=rgb24,crop=1:1:6:${height - 8}`,
      "-f",
      "rawvideo",
      "-",
    ],
    { stderr: "inherit" },
  );

  const pixel = new Uint8Array(await new Response(ffmpeg.stdout).arrayBuffer());

  if ((await ffmpeg.exited) !== 0 || pixel.length < 3) {
    throw new Error(`ffmpeg couldn't read ${video}`);
  }

  return `#${pixel.subarray(0, 3).toHex()}`;
};

const recordView = async (
  browser: Browser,
  demo: Demo,
  name: string,
  url: string,
  dir: string,
): Promise<Take> => {
  const view = demo.views[name];

  if (view === undefined) throw new Error(`No view called ${name}`);

  const probe = await open(browser, demo, view, url, 1);
  const size = await boxOf(probe.frame);

  await probe.context.close();

  const scale = Math.min(
    footageRoom.width / size.width,
    footageRoom.height / size.height,
  );

  // The screencast's pictures are only this size when the whole browser is.
  const recorder = await launchVideoBrowser(undefined, "recording a demo", [
    `--force-device-scale-factor=${scale}`,
  ]);

  const { context, page, frame } = await open(recorder, demo, view, url, scale);
  const touch = view.touch === true;

  for (const action of view.before ?? []) {
    await page.locator(action.press).click();
    await sleep(0.6);
  }

  for (const selector of view.hide ?? []) {
    await page.locator(selector).evaluate((element) => {
      element.setAttribute("style", "display: none");
    });
  }

  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });

  const box = await boxOf(frame);

  const crop = {
    x: Math.round(box.x * scale),
    y: Math.round(box.y * scale),
    width: even(box.width * scale),
    height: even(box.height * scale),
  };

  const toClip = (x: number, y: number) => ({
    x: Math.round((x - box.x) * scale),
    y: Math.round((y - box.y) * scale),
  });

  const frames = join(dir, `${name}-frames`);

  await rm(frames, { recursive: true, force: true });
  await mkdir(frames, { recursive: true });

  const shots: { t: number; file: string }[] = [];
  const writes: Promise<number>[] = [];
  const cdp = await context.newCDPSession(page);

  const onFrame = (event: {
    data: string;
    sessionId: number;
    metadata: { timestamp?: number };
  }) => {
    const file = join(frames, `${String(shots.length).padStart(5, "0")}.jpg`);

    shots.push({ t: event.metadata.timestamp ?? Date.now() / 1000, file });
    writes.push(Bun.write(file, Buffer.from(event.data, "base64")));
    void cdp.send("Page.screencastFrameAck", { sessionId: event.sessionId });
  };

  cdp.on("Page.screencastFrame", onFrame);

  // The pointer rests low, past the middle, where it lights nothing.
  const rest = { x: box.x + box.width * 0.6, y: box.y + box.height * 0.96 };
  let mouse = rest;
  let down = false;

  if (!touch) await page.mouse.move(mouse.x, mouse.y);

  // PNG is too slow to keep up at these sizes.
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95 });
  await sleep(0.3);

  const zero = Date.now() / 1000;
  const now = () => Date.now() / 1000 - zero;
  const pointer: Point[] = [];

  const note = () =>
    pointer.push({ t: now(), ...toClip(mouse.x, mouse.y), down });

  if (!touch) note();

  const moveTo = async (x: number, y: number, seconds: number) => {
    const from = mouse;
    const start = now();

    note();

    for (;;) {
      const p = Math.min(1, (now() - start) / seconds);

      mouse = {
        x: from.x + (x - from.x) * ease(p),
        y: from.y + (y - from.y) * ease(p),
      };
      await page.mouse.move(mouse.x, mouse.y);
      note();

      if (p === 1) return;

      await sleep(0.012);
    }
  };

  const run = async (step: DemoStep): Promise<StepMark> => {
    const start = now();
    const presses: { t: number; x: number; y: number }[] = [];
    const keys: { t: number; key: string }[] = [];
    let highlight: Box | undefined;

    if (step.highlight !== undefined) {
      const target = await boxOf(page.locator(step.highlight));
      const corner = toClip(target.x, target.y);

      highlight = {
        ...corner,
        width: Math.round(target.width * scale),
        height: Math.round(target.height * scale),
      };
    }

    // Long enough to read the caption's first words before anything moves,
    // and to see what's highlighted before it's pressed.
    await sleep(highlight === undefined ? 0.3 : 1.1);

    for (const selector of step.press ?? []) {
      const target = page.locator(selector);
      const to = center(await boxOf(target));

      if (touch) {
        await sleep(0.4);
        presses.push({ t: now(), ...toClip(to.x, to.y) });
        await page.touchscreen.tap(to.x, to.y);
      } else {
        await moveTo(to.x, to.y, 0.7);
        await sleep(0.25);

        // The control may have moved while the pointer went to it.
        const after = center(await boxOf(target));

        await moveTo(after.x, after.y, 0.05);
        presses.push({ t: now(), ...toClip(after.x, after.y) });
        down = true;
        await page.mouse.down();
        await sleep(0.1);
        down = false;
        await page.mouse.up();
        note();
      }

      await sleep(0.7);
    }

    if (step.drag !== undefined) {
      const from = center(
        await boxOf(page.locator(step.drag.on)),
        step.drag.at,
      );

      const [dx, dy] = step.drag.by;

      await moveTo(from.x, from.y, 0.7);
      await sleep(0.2);
      presses.push({ t: now(), ...toClip(from.x, from.y) });
      down = true;
      await page.mouse.down();
      await moveTo(from.x + dx, from.y + dy, 1);
      await sleep(0.2);
      await moveTo(from.x - dx / 2, from.y - dy / 2, 1.1);
      down = false;
      await page.mouse.up();
      note();
    }

    // A pointer resting on what it pressed or dragged would keep it lit.
    const pressed = (step.press?.length ?? 0) > 0 || step.drag !== undefined;

    if (pressed && !touch) {
      await sleep(0.25);
      await moveTo(rest.x, rest.y, 0.5);
    }

    for (const key of step.quietKeys ?? []) {
      await page.keyboard.press(key);
      await sleep(0.2);
    }

    for (const key of step.keys ?? []) {
      keys.push({ t: now(), key });
      await page.keyboard.press(key);
      await sleep(0.45);
    }

    if (step.wait !== undefined) await page.locator(step.wait).waitFor();

    await sleep(step.hold ?? 1);

    const mark = { id: step.id, start, end: now(), presses, keys };

    return highlight === undefined ? mark : { ...mark, highlight };
  };

  const steps: StepMark[] = [];

  for (const step of demo.steps.filter((each) => each.view === name)) {
    steps.push(await run(step));
  }

  const duration = now();

  // A picture arriving after the browser closes can't be answered.
  cdp.off("Page.screencastFrame", onFrame);
  await cdp.send("Page.stopScreencast");
  await Promise.all(writes);
  await recorder.close();

  // The screencast only sends a picture when the page changes, so each one
  // lasts until the next.
  const first = Math.max(
    0,
    shots.findLastIndex((shot) => shot.t <= zero),
  );

  const shown = shots.slice(first);

  const list = shown.flatMap((shot, index) => {
    const from = Math.max(0, shot.t - zero);
    const to = (shown[index + 1]?.t ?? zero + duration) - zero;

    return [`file '${shot.file}'`, `duration ${Math.max(0.001, to - from)}`];
  });

  const last = shown.at(-1);

  if (last === undefined) throw new Error(`Nothing was recorded for ${name}`);

  // The join drops the last duration unless its picture is listed again.
  list.push(`file '${last.file}'`);

  await Bun.write(join(frames, "list.txt"), list.join("\n"));

  const video = join(dir, `${name}.mp4`);

  const encode = Bun.spawn(
    [
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      join(frames, "list.txt"),
      "-vf",
      `crop=${crop.width}:${crop.height}:${crop.x}:${crop.y},fps=30,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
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
    ],
    { stdout: "inherit", stderr: "inherit" },
  );

  if ((await encode.exited) !== 0) {
    throw new Error(`ffmpeg couldn't join the ${name} recording`);
  }

  await rm(frames, { recursive: true, force: true });

  return {
    view: name,
    video,
    width: crop.width,
    height: crop.height,
    duration,
    touch,
    background: await edgeColor(video, crop.height),
    pointer,
    steps,
  };
};

export const recordDemo = async (
  browser: Browser,
  demo: Demo,
  build: string,
  dir: string,
): Promise<Take[]> => {
  const server = serve(build);
  const url = `http://127.0.0.1:${server.port}${demo.url}`;
  const takes: Take[] = [];

  try {
    // In the order the steps first use them.
    for (const name of new Set(demo.steps.map((step) => step.view))) {
      takes.push(await recordView(browser, demo, name, url, dir));
    }
  } finally {
    await server.stop(true);
  }

  return takes;
};
