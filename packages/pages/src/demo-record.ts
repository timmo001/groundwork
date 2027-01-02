/**
 * Records a demo's views from its built web page: the page's own controls,
 * really pressed, in headless Chromium with the outside network blocked. It
 * writes down when each step happened and where the pointer was, so nothing
 * drawn over the clip is timed by hand. Every wait says what it waits for,
 * and leaves a picture of the page when it gives up.
 *
 * @module
 */
import { mkdir, rm } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import type { Browser, BrowserContext, Locator, Page } from "playwright-core";

import type { Action, DemoStep, DemoView, WebDemo } from "./demo-file.ts";
import { untilPressable } from "./demo-ready.ts";
import { hold, must } from "./demo-run.ts";
import { launchVideoBrowser } from "./video-browser.ts";

/** A box in the clip's own pixels, or the page's. */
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

/** What happened, in seconds from the take's first picture. */
export interface StepMark {
  readonly id: string;
  readonly start: number;
  readonly end: number;
  readonly presses: readonly { t: number; x: number; y: number }[];
  readonly keys: readonly { t: number; key: string }[];
  readonly highlight?: Box;
  /** The page's smallest text in the finished picture, at the step's end. */
  readonly smallest?: { readonly size: number; readonly text: string };
}

/** A color, from the take's frame it starts on. */
export interface Shade {
  readonly at: number;
  readonly color: string;
}

/** One view recorded over the steps that follow each other in it. */
export interface Take {
  readonly id: string;
  readonly view: string;
  readonly video: string;
  readonly width: number;
  readonly height: number;
  readonly duration: number;
  readonly touch: boolean;
  /** The clip's own color at its edge, for the panel around it. */
  readonly background: readonly Shade[];
  readonly pointer: readonly Point[];
  readonly steps: readonly StepMark[];
}

export interface Recording {
  readonly takes: readonly Take[];
  /** Addresses outside the site that the page asked for, and didn't get. */
  readonly blocked: readonly string[];
}

/** The most room a clip gets, so it's never scaled when it's placed. */
export const footageRoom = { width: 1760, height: 840 };

/** How long one wait gets. A loaded machine takes many times longer. */
const limit = 60_000;

const even = (value: number) => Math.floor(value / 2) * 2;

const sleep = (seconds: number) => Bun.sleep(seconds * 1000);

const naming = async <T>(what: string, wait: () => Promise<T>): Promise<T> => {
  try {
    return await wait();
  } catch (error) {
    const said = error instanceof Error ? error.message : String(error);
    const lines = Bun.stripANSI(said).split("\n");

    // What's in the way comes late in Playwright's log, so it's kept too.
    const covered = lines.find((line) => line.includes("intercepts pointer"));
    const first = lines.slice(0, 6);

    if (covered !== undefined && !first.includes(covered)) first.push(covered);

    throw new Error(`${what}\n${first.join("\n")}`, { cause: error });
  }
};

/**
 * Serves the built site, also under the folder of the page it opens, so a
 * build made for a base path works as it is.
 */
const serve = (root: string, url: string) => {
  const opened = new URL(url, "http://site").pathname;
  const base = opened.slice(0, opened.lastIndexOf("/") + 1);

  return Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      const path = decodeURIComponent(new URL(request.url).pathname);

      const paths = [path];

      if (base !== "/" && path.startsWith(base)) {
        paths.push(`/${path.slice(base.length)}`);
      }

      const candidates = paths.flatMap((each) => [
        each,
        `${each}/index.html`,
        `${each}.html`,
      ]);

      // A route the app handles itself, reached by its own address.
      if (
        extname(path) === "" &&
        request.headers.get("accept")?.includes("text/html") === true
      ) {
        candidates.push("/index.html");
      }

      for (const candidate of candidates) {
        const target = resolve(root, `.${candidate}`);

        if (target !== root && !target.startsWith(`${root}${sep}`)) continue;

        const file = Bun.file(target);

        if (await file.exists()) return new Response(file);
      }

      return new Response("Not found", { status: 404 });
    },
  });
};

/** Waits for the page's own load, its fonts and its pictures. */
const settle = async (page: Page, where: string) => {
  await naming(`${where}: waiting for the page to load`, () =>
    page.waitForLoadState("load", { timeout: limit }),
  );

  const pending = () =>
    page.evaluate(() => {
      const waiting: string[] = [];

      const look = (root: Document | ShadowRoot) => {
        for (const element of root.querySelectorAll("*")) {
          if (element.shadowRoot !== null) look(element.shadowRoot);

          if (element instanceof HTMLImageElement) {
            element.loading = "eager";

            if (!element.complete) waiting.push(element.currentSrc);
          }
        }
      };

      look(document);

      if (document.fonts.status !== "loaded") waiting.push("a font");

      return waiting;
    });

  const until = Date.now() + limit;

  // Two frames, so that what the page just drew has asked for its files.
  await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  );

  for (;;) {
    const waiting = await pending();

    if (waiting.length === 0) return;

    if (Date.now() > until) {
      throw new Error(
        `${where}: waiting for fonts and pictures to load, still not there: ${waiting.join(", ")}`,
      );
    }

    await sleep(0.1);
  }
};

const dress = async (page: Page, view: DemoView) => {
  if (view.css !== undefined) {
    await page.evaluate((css) => {
      if (document.getElementById("gw-demo-css") !== null) return;

      const style = document.createElement("style");

      style.id = "gw-demo-css";
      style.textContent = css;
      document.head.append(style);
    }, view.css);
  }

  for (const selector of view.hide) {
    await page.locator(selector).evaluateAll((elements) => {
      for (const element of elements) {
        element.setAttribute("style", "display: none !important");
      }
    });
  }
};

interface Site {
  readonly demo: WebDemo;
  /** The server's address, without a path. */
  readonly origin: string;
  readonly blocked: Set<string>;
}

const open = async (
  browser: Browser,
  site: Site,
  name: string,
  view: DemoView,
  scale: number,
) => {
  const context: BrowserContext = await browser.newContext({
    viewport: view.viewport,
    deviceScaleFactor: scale,
    colorScheme: site.demo.mode === "light" ? "light" : "dark",
    hasTouch: view.touch,
    isMobile: view.touch,
  });

  context.setDefaultTimeout(limit);

  const { host } = new URL(site.origin);

  await context.route("**/*", (route) => {
    const url = route.request().url();

    if (new URL(url).host === host) return route.continue();

    site.blocked.add(url);

    return route.abort();
  });
  await context.routeWebSocket(/.*/, (socket) => {
    if (new URL(socket.url()).host === host) {
      socket.connectToServer();
    } else {
      site.blocked.add(socket.url());
      void socket.close();
    }
  });

  const page = await context.newPage();
  const where = `view "${name}"`;

  const url = new URL(
    view.url ?? site.demo.url,
    new URL(site.demo.url, site.origin),
  ).href;

  await naming(`${where}: waiting for ${url} to open`, () =>
    page.goto(url, { waitUntil: "domcontentloaded", timeout: limit }),
  );
  await settle(page, where);

  const frame = view.frame === undefined ? undefined : page.locator(view.frame);

  if (frame !== undefined) {
    await naming(`${where}: frame: waiting for ${view.frame} to show`, () =>
      frame.waitFor(),
    );
  }

  await dress(page, view);
  await frame?.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await sleep(0.8);

  return { context, page, frame };
};

const boxOf = async (target: Locator, where: string): Promise<Box> => {
  await naming(`${where}: waiting for it to show`, () =>
    target.waitFor({ timeout: limit }),
  );

  const box = await naming(`${where}: waiting for its place on the page`, () =>
    target.boundingBox(),
  );

  if (box === null) throw new Error(`${where}: there's nothing to see there`);

  return box;
};

const center = (box: Box, at: readonly [number, number] = [0.5, 0.5]) => ({
  x: box.x + box.width * at[0],
  y: box.y + box.height * at[1],
});

const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

/** The page's smallest words inside the picture, in CSS pixels. */
const smallestText = (page: Page, picture: Box) =>
  page.evaluate((box) => {
    let least: { size: number; text: string } | undefined;

    const look = (root: Document | ShadowRoot) => {
      for (const element of root.querySelectorAll("*")) {
        if (element.shadowRoot !== null) look(element.shadowRoot);

        if (!(element instanceof HTMLElement)) continue;

        const text = [...element.childNodes]
          .flatMap((node) =>
            node.nodeType === Node.TEXT_NODE ? [node.textContent ?? ""] : [],
          )
          .join("")
          .trim();

        if (
          text === "" ||
          !element.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          })
        ) {
          continue;
        }

        const rect = element.getBoundingClientRect();

        const inside =
          rect.width > 1 &&
          rect.height > 1 &&
          rect.right > box.x &&
          rect.left < box.x + box.width &&
          rect.bottom > box.y &&
          rect.top < box.y + box.height;

        const size =
          Number.parseFloat(getComputedStyle(element).fontSize) *
          element.currentCSSZoom;

        if (inside && size > 0 && size < (least?.size ?? Infinity)) {
          least = { size, text: text.slice(0, 40) };
        }
      }
    };

    look(document);

    return least;
  }, picture);

/**
 * The colors at a clip's lower left corner, as the clip has them, so the panel
 * around it stays the page's shade. It changes only in the steps that changed
 * the page's theme.
 */
export const edgeShades = async (
  video: string,
  width: number,
  height: number,
  themed: readonly StepMark[],
): Promise<readonly Shade[]> => {
  const corners = [
    [6, height - 8],
    [6, 6],
    [width - 8, 6],
    [width - 8, height - 8],
  ];

  const { stdout } = await must(`Reading ${video}`, [
    "ffmpeg",
    "-v",
    "error",
    "-i",
    video,
    "-filter_complex",
    `format=rgb24,split=4[a][b][c][d];${corners.map(([x, y], i) => `[${"abcd"[i]}]crop=1:1:${x}:${y}[${i}]`).join(";")};[0][1][2][3]hstack=4`,
    "-f",
    "rawvideo",
    "-",
  ]);

  const shades: Shade[] = [];
  let from = stdout.subarray(0, 12);
  let previous = from;

  const differs = (frame: Buffer, other: Buffer, corner: number, by: number) =>
    [0, 1, 2].some(
      (channel) =>
        Math.abs(
          (frame[corner * 3 + channel] ?? 0) -
            (other[corner * 3 + channel] ?? 0),
        ) > by,
    );

  for (let at = 0; at * 12 < stdout.length; at += 1) {
    const frame = stdout.subarray(at * 12, at * 12 + 12);

    // The picture of a step's last change can arrive a few frames after it.
    const theming = themed.some(
      ({ start, end }) => at >= start * 30 && at <= end * 30 + 5,
    );

    // A theme changes the corners in one go, which a toast or a hover doesn't.
    const together =
      differs(frame, previous, 0, 0) &&
      [1, 2, 3].filter((i) => differs(frame, previous, i, 0)).length > 1;

    previous = frame;

    if (at > 0 && !(theming && together && differs(frame, from, 0, 2)))
      continue;

    from = frame;
    shades.push({ at, color: `#${frame.subarray(0, 3).toString("hex")}` });
  }

  return shades;
};

const openSession = async (
  site: Site,
  prober: () => Promise<Browser>,
  name: string,
  view: DemoView,
) => {
  let size: { width: number; height: number } = view.viewport;

  if (view.frame !== undefined) {
    const probe = await open(await prober(), site, name, view, 1);

    size = await boxOf(
      probe.page.locator(view.frame),
      `view "${name}": frame ${view.frame}`,
    );
    await probe.context.close();
  }

  const scale = Math.min(
    footageRoom.width / size.width,
    footageRoom.height / size.height,
  );

  // The screencast's pictures are only this size when the whole browser is.
  const browser = await launchVideoBrowser(
    undefined,
    "recording a demo",
    [`--force-device-scale-factor=${scale}`],
    { demo: true },
  );

  const release = hold(() => browser.close());

  const opened = await open(browser, site, name, view, scale);
  const { page, context, frame } = opened;

  const box =
    frame === undefined
      ? { x: 0, y: 0, ...view.viewport }
      : await boxOf(frame, `view "${name}": frame ${view.frame}`);

  // The pointer rests low, past the middle, where it lights nothing.
  const rest = { x: box.x + box.width * 0.6, y: box.y + box.height * 0.96 };

  return {
    name,
    view,
    page,
    frame,
    box,
    scale,
    rest,
    mouse: rest,
    cdp: await context.newCDPSession(page),
    close: async () => {
      await browser.close();
      release();
    },
  };
};

type Session = Awaited<ReturnType<typeof openSession>>;

/** What a performer writes down, times in seconds from `zero`. */
interface Notes {
  zero: number;
  pointer: Point[];
  presses: { t: number; x: number; y: number }[];
  keys: { t: number; key: string }[];
}

/** A step's mark while it's being filled in. */
type Mark = { -readonly [Key in keyof StepMark]: StepMark[Key] };

/** The performer of one session's actions, noting what it does. */
const performer = (session: Session) => {
  const { page, view, box, scale, rest, cdp } = session;
  const touch = view.touch;

  const notes: Notes = {
    zero: Date.now() / 1000,
    pointer: [],
    presses: [],
    keys: [],
  };

  let down = false;

  const now = () => Date.now() / 1000 - notes.zero;

  const toClip = (x: number, y: number) => ({
    x: Math.round((x - box.x) * scale),
    y: Math.round((y - box.y) * scale),
  });

  const note = () =>
    notes.pointer.push({
      t: now(),
      ...toClip(session.mouse.x, session.mouse.y),
      down,
    });

  /**
   * Eases from 0 to 1 against the clock, so a slow browser answers fewer times
   * rather than making the movement longer.
   */
  const travel = async (
    seconds: number,
    move: (done: number) => Promise<void>,
  ) => {
    const start = now();

    for (;;) {
      const p = Math.min(1, (now() - start) / seconds);

      await move(ease(p));

      if (p === 1) return;

      await sleep(0.012);
    }
  };

  /** One of a row of actions, its time on camera counting how long it took. */
  const paced = async (seconds: number, act: () => Promise<void>) => {
    const start = now();

    await act();
    await sleep(Math.max(0, seconds - (now() - start)));
  };

  const moveTo = async (x: number, y: number, seconds: number) => {
    const from = session.mouse;

    note();

    await travel(seconds, async (done) => {
      session.mouse = {
        x: from.x + (x - from.x) * done,
        y: from.y + (y - from.y) * done,
      };
      await page.mouse.move(session.mouse.x, session.mouse.y);
      note();
    });
  };

  /** A pointer resting on what it pressed or dragged would keep it lit. */
  const park = async () => {
    if (touch || (session.mouse.x === rest.x && session.mouse.y === rest.y)) {
      return;
    }

    await sleep(0.25);
    await moveTo(rest.x, rest.y, 0.5);
  };

  const inPicture = (at: { x: number; y: number }) =>
    at.x >= box.x &&
    at.x <= box.x + box.width &&
    at.y >= box.y &&
    at.y <= box.y + box.height;

  const unmoved = async (where: string) => {
    if (session.frame === undefined) return;

    const after = await boxOf(session.frame, where);

    if (Math.abs(after.x - box.x) > 1 || Math.abs(after.y - box.y) > 1) {
      throw new Error(
        `${where}: that scrolls the frame out of the picture; only what's inside the frame can scroll`,
      );
    }
  };

  /** Where a target is, brought into the picture first if it has to be. */
  const reach = async (selector: string, where: string) => {
    const target = page.locator(selector);
    let found = await boxOf(target, where);

    if (!inPicture(center(found))) {
      await target.evaluate((element) =>
        element.scrollIntoView({
          block: "center",
          inline: "nearest",
          behavior: "smooth",
        }),
      );

      for (let last = found, tries = 0; tries < 30; tries++, last = found) {
        await sleep(0.1);
        found = await boxOf(target, where);

        if (found.x === last.x && found.y === last.y) break;
      }

      await unmoved(where);

      if (!inPicture(center(found))) {
        throw new Error(`${where}: it's outside the picture`);
      }
    }

    return { target, box: found };
  };

  /**
   * Also waits until nothing covers the point to be pressed, which a raw
   * pointer wouldn't notice.
   */
  const pressableAt = (
    target: Locator,
    where: string,
    from: readonly [number, number],
    settle: boolean,
  ) =>
    naming(`${where}: waiting for it to take a press`, () =>
      untilPressable(target, { from, settle, timeout: limit }),
    );

  const takes = async (
    selector: string,
    where: string,
    from: readonly [number, number] = [0.5, 0.5],
  ) => {
    const { target } = await reach(selector, where);

    await pressableAt(target, where, from, true);

    return { target, box: await boxOf(target, where) };
  };

  const press = async (selector: string, where: string) => {
    const found = await takes(selector, where);
    const to = center(found.box);

    if (touch) {
      await sleep(0.4);
      await pressableAt(found.target, where, [0.5, 0.5], false);
      notes.presses.push({ t: now(), ...toClip(to.x, to.y) });
      await page.touchscreen.tap(to.x, to.y);
    } else {
      await moveTo(to.x, to.y, 0.7);
      await sleep(0.25);
      // Nothing may have come over it while the pointer went to it.
      await pressableAt(found.target, where, [0.5, 0.5], false);

      // The control may have moved while the pointer went to it.
      const after = center(await boxOf(found.target, where));

      await moveTo(after.x, after.y, 0.05);
      notes.presses.push({ t: now(), ...toClip(after.x, after.y) });
      down = true;
      await page.mouse.down();
      await sleep(0.1);
      down = false;
      await page.mouse.up();
      note();
    }

    await sleep(0.7);
  };

  const touching = (
    type: "touchStart" | "touchMove" | "touchEnd",
    points: { x: number; y: number }[],
  ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });

  const drag = async (
    action: Extract<Action, { kind: "drag" }>,
    where: string,
  ) => {
    const found = await takes(action.target, where, action.from);
    const from = center(found.box, action.from);
    const [dx, dy] = action.by;

    if (touch) {
      await sleep(0.4);
      await pressableAt(found.target, where, action.from, false);
      notes.presses.push({ t: now(), ...toClip(from.x, from.y) });
      await touching("touchStart", [from]);

      await travel(1, async (done) => {
        await touching("touchMove", [
          { x: from.x + dx * done, y: from.y + dy * done },
        ]);
      });
      await touching("touchEnd", []);
    } else {
      await moveTo(from.x, from.y, 0.7);
      await sleep(0.2);
      await pressableAt(found.target, where, action.from, false);
      notes.presses.push({ t: now(), ...toClip(from.x, from.y) });
      down = true;
      await page.mouse.down();
      await moveTo(from.x + dx, from.y + dy, 1);
      await sleep(0.2);
      down = false;
      await page.mouse.up();
      note();
    }

    await sleep(0.3);
  };

  const scroll = async (
    action: Extract<Action, { kind: "scroll" }>,
    where: string,
  ) => {
    const target = page.locator(action.target ?? "html");

    if (action.target !== undefined) await reach(action.target, where);

    const moved = await target.evaluate(async (element, [dx, dy]) => {
      const scrolls = (node: Element) => {
        const style = getComputedStyle(node);
        const root = node === document.scrollingElement;

        const along = (size: number, room: number, overflow: string) =>
          size > room + 1 &&
          (root ? overflow !== "hidden" : /auto|scroll/.test(overflow));

        return (
          (dy !== 0 &&
            along(node.scrollHeight, node.clientHeight, style.overflowY)) ||
          (dx !== 0 &&
            along(node.scrollWidth, node.clientWidth, style.overflowX))
        );
      };

      let node: Element | null = element;

      while (node !== null && !scrolls(node)) {
        const parent: Node | null = node.parentNode;

        node = parent instanceof ShadowRoot ? parent.host : node.parentElement;
      }

      if (node === null) return false;

      const from = { left: node.scrollLeft, top: node.scrollTop };
      const start = performance.now();

      await new Promise<void>((done) => {
        const frame = () => {
          const p = Math.min(1, (performance.now() - start) / 900);
          const eased = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;

          node.scrollTo({
            left: from.left + dx * eased,
            top: from.top + dy * eased,
            behavior: "instant",
          });

          if (p < 1) requestAnimationFrame(frame);
          else done();
        };

        requestAnimationFrame(frame);
      });

      return node.scrollLeft !== from.left || node.scrollTop !== from.top;
    }, action.by);

    if (!moved) throw new Error(`${where}: nothing there scrolls that way`);

    await unmoved(where);
    await sleep(0.4);
  };

  const perform = async (action: Action, where: string) => {
    const at =
      "target" in action && action.target !== undefined
        ? `${where}, ${action.kind} ${action.target}`
        : `${where}, ${action.kind}`;

    switch (action.kind) {
      case "press":
        await press(action.target, at);
        break;
      case "drag":
        await drag(action, at);
        break;
      case "type":
        await press(action.target, at);
        await park();

        for (const letter of action.text) {
          await paced(0.07, () => page.keyboard.type(letter));
        }

        await sleep(0.4);
        break;
      case "keys":
        await park();

        for (const key of action.keys) {
          if (action.show) notes.keys.push({ t: now(), key });

          await paced(action.show ? 0.45 : 0.2, () =>
            naming(`${at}: pressing ${key}`, () => page.keyboard.press(key)),
          );
        }

        break;
      case "go": {
        await park();

        const url = new URL(action.address, page.url()).href;

        await naming(`${at}: waiting for ${url} to open`, () =>
          page.goto(url, { waitUntil: "domcontentloaded", timeout: limit }),
        );
        await settle(page, at);
        await sleep(0.4);
        break;
      }

      case "scroll":
        await park();
        await scroll(action, at);
        break;
      case "wait":
        await park();
        await naming(`${at}: waiting for it to show`, () =>
          page.locator(action.target).waitFor({ timeout: limit }),
        );
        break;
    }

    await dress(page, view);
  };

  const step = async (each: DemoStep): Promise<StepMark> => {
    const where = `step "${each.id}"`;
    const start = now();
    let highlight: Box | undefined;

    notes.presses = [];
    notes.keys = [];

    if (each.highlight !== undefined) {
      const found = await reach(
        each.highlight,
        `${where}, highlight ${each.highlight}`,
      );

      highlight = {
        ...toClip(found.box.x, found.box.y),
        width: Math.round(found.box.width * scale),
        height: Math.round(found.box.height * scale),
      };
    }

    // Long enough to read the caption's first words before anything moves,
    // and to see what's highlighted before it's pressed.
    await sleep(highlight === undefined ? 0.3 : 1.1);

    for (const [index, action] of each.do.entries()) {
      await perform(action, `${where}, do ${index + 1}`);
    }

    await park();
    await sleep(each.hold);

    const text = await smallestText(page, box);

    const mark: Mark = {
      id: each.id,
      start,
      end: now(),
      presses: notes.presses,
      keys: notes.keys,
    };

    if (highlight !== undefined) mark.highlight = highlight;

    if (text !== undefined) {
      mark.smallest = { ...text, size: text.size * scale };
    }

    return mark;
  };

  return { notes, now, note, perform, step };
};

/** Records the steps that follow each other in one view. */
const recordTake = async (
  session: Session,
  steps: readonly DemoStep[],
  id: string,
  dir: string,
): Promise<Take> => {
  const { page, view, box, scale, cdp } = session;
  const where = `view "${session.name}"`;
  const frames = join(dir, `${id}-frames`);

  await rm(frames, { recursive: true, force: true });
  await mkdir(frames, { recursive: true });

  const shots: { t: number; file: string }[] = [];
  const writes: Promise<number>[] = [];

  const onFrame = (frame: {
    data: string;
    sessionId: number;
    metadata: { timestamp?: number };
  }) => {
    const file = join(frames, `${String(shots.length).padStart(5, "0")}.jpg`);

    shots.push({ t: frame.metadata.timestamp ?? Date.now() / 1000, file });
    writes.push(Bun.write(file, Buffer.from(frame.data, "base64")));
    // Answering fails only once the recording is already over.
    cdp
      .send("Page.screencastFrameAck", { sessionId: frame.sessionId })
      .catch(() => {});
  };

  cdp.on("Page.screencastFrame", onFrame);

  if (!view.touch) await page.mouse.move(session.mouse.x, session.mouse.y);

  // PNG is too slow to keep up at these sizes.
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95 });

  const until = Date.now() + limit;

  while (shots.length === 0) {
    if (Date.now() > until) {
      throw new Error(`${where}: waiting for the first picture of the page`);
    }

    await sleep(0.05);
  }

  await sleep(0.3);

  const act = performer(session);

  if (!view.touch) act.note();

  // What a page says about its theme on its root, which a scroll leaves alone.
  const look = () =>
    page.evaluate(() =>
      JSON.stringify(
        [document.documentElement, document.body].map((element) => {
          const { backgroundColor, color, colorScheme } =
            getComputedStyle(element);

          return [
            backgroundColor,
            color,
            colorScheme,
            element.className,
            element.dataset,
          ];
        }),
      ),
    );

  const marks: StepMark[] = [];
  const themed: StepMark[] = [];
  let before = await look();

  for (const step of steps) {
    const mark = await act.step(step);
    const after = await look();

    marks.push(mark);

    if (after !== before) themed.push(mark);

    before = after;
  }

  const duration = act.now();
  const { zero, pointer } = act.notes;

  // A picture arriving after the browser closes can't be answered.
  cdp.off("Page.screencastFrame", onFrame);
  await cdp.send("Page.stopScreencast");
  await Promise.all(writes);

  // The screencast only sends a picture when the page changes, so each one
  // lasts until the next.
  const first = Math.max(
    0,
    shots.findLastIndex((shot) => shot.t <= zero),
  );

  const shown = shots.slice(first);

  // A quote in the path would otherwise end the name early.
  const listed = (file: string) => `file '${file.replaceAll("'", "'\\''")}'`;

  const list = shown.flatMap((shot, index) => {
    const from = Math.max(0, shot.t - zero);
    const to = (shown[index + 1]?.t ?? zero + duration) - zero;

    return [listed(shot.file), `duration ${Math.max(0.001, to - from)}`];
  });

  const last = shown.at(-1);

  if (last === undefined) throw new Error(`${where}: nothing was recorded`);

  // The join drops the last duration unless its picture is listed again.
  list.push(listed(last.file));

  await Bun.write(join(frames, "list.txt"), list.join("\n"));

  const crop = {
    x: Math.round(box.x * scale),
    y: Math.round(box.y * scale),
    width: even(box.width * scale),
    height: even(box.height * scale),
  };

  const video = join(dir, `${id}.mp4`);

  await must(`Joining the ${id} recording`, [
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
  ]);

  await rm(frames, { recursive: true, force: true });

  return {
    id,
    view: session.name,
    video,
    width: crop.width,
    height: crop.height,
    duration,
    touch: view.touch,
    background: await edgeShades(video, crop.width, crop.height, themed),
    pointer,
    steps: marks,
  };
};

/** The steps in their order, split where the view changes. */
const runs = (steps: readonly DemoStep[]) => {
  const split: { view: string; steps: DemoStep[] }[] = [];

  for (const step of steps) {
    const last = split.at(-1);

    if (last?.view === step.view) last.steps.push(step);
    else split.push({ view: step.view, steps: [step] });
  }

  return split;
};

export const recordDemo = async (
  demo: WebDemo,
  options: {
    /** The built site's folder. */
    readonly site: string;
    readonly parts: string;
    /** Where the page's picture goes when something fails. */
    readonly failure: string;
  },
): Promise<Recording> => {
  const server = serve(resolve(options.site), demo.url);
  const releaseServer = hold(() => server.stop(true));

  const site: Site = {
    demo,
    origin: `http://127.0.0.1:${server.port}`,
    blocked: new Set(),
  };

  const sessions = new Map<string, Session>();
  const takes: Take[] = [];
  let probe: Promise<Browser> | undefined;
  let releaseProbe = () => {};
  let current: Page | undefined;

  const prober = async () => {
    probe ??= launchVideoBrowser(undefined, "recording a demo", [], {
      demo: true,
    });

    const browser = await probe;

    releaseProbe();
    releaseProbe = hold(() => browser.close());

    return browser;
  };

  try {
    for (const [index, each] of runs(demo.steps).entries()) {
      let session = sessions.get(each.view);

      if (session === undefined) {
        const view = demo.views[each.view];

        if (view === undefined) throw new Error(`No view called ${each.view}`);

        session = await openSession(site, prober, each.view, view);
        sessions.set(each.view, session);
        current = session.page;

        const before = performer(session);

        for (const [at, action] of view.before.entries()) {
          await before.perform(action, `view "${each.view}", before ${at + 1}`);
        }

        await session.page.evaluate(() => {
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
        });
      }

      current = session.page;
      takes.push(
        await recordTake(
          session,
          each.steps,
          `${each.view}-${index + 1}`,
          options.parts,
        ),
      );
    }
  } catch (error) {
    // The page may be what's stuck, so the picture gets its own short wait.
    const pictured = await current
      ?.screenshot({ path: options.failure, timeout: 15_000 })
      .then(
        () => true,
        () => false,
      );

    const said = error instanceof Error ? error.message : String(error);

    const blocked =
      site.blocked.size === 0
        ? ""
        : `\nBlocked, being outside the site:\n${[...site.blocked].join("\n")}`;

    throw new Error(
      `${said}${blocked}${pictured === true ? `\nA picture of the page then: ${options.failure}` : ""}`,
      { cause: error },
    );
  } finally {
    await Promise.allSettled([
      ...[...sessions.values()].map((session) => session.close()),
      probe?.then((browser) => browser.close()),
    ]);
    releaseProbe();
    await server.stop(true);
    releaseServer();
  }

  return { takes, blocked: [...site.blocked] };
};
