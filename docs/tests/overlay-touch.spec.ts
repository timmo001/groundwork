/**
 * Closing overlays by touch on a phone, 390 by 844 with touch emulation: a
 * bottom `gw-sheet`, start and end sheets and a `gw-dialog` opening as a
 * bottom sheet. A tap outside closes whatever is open as the finger lifts,
 * even one that drifts far enough for the browser to take it for a scroll,
 * and never presses the page underneath. A button in a sheet that closes it
 * and opens the dialog leaves the dialog open, and the dialog's body still
 * scrolls by swiping. With the safe areas set, a bottom sheet stops below
 * the status bar and a side sheet's header clears it.
 *
 * Touch lives here rather than in a tear browser suite, since tear's
 * deterministic frames never dispatch touch input.
 *
 * @module
 */
import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";

type Which = "bottom" | "start" | "end" | "dialog";

/** The safe areas set where the browser takes them: a status bar and a home bar. */
const insetTop = 40;
const insetBottom = 24;

/** Where a tap lands outside each overlay. */
const outside: Record<Which, { readonly x: number; readonly y: number }> = {
  bottom: { x: 195, y: 60 },
  start: { x: 370, y: 420 },
  end: { x: 20, y: 420 },
  dialog: { x: 195, y: 60 },
};

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: "reduce",
});

/** A finger down at `x`, `y`, moving `dx`, `dy` in steps, then up. */
const touch = async (cdp: CDPSession, x: number, y: number, dx: number, dy: number) => {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });

  for (let step = 1; step <= 6; step++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + (dx * step) / 6, y: y + (dy * step) / 6 }],
    });
  }

  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};

/**
 * The sheet page with the overlays added over a full-screen button that
 * counts presses, and the safe areas set. Returns whether they took.
 */
const setUp = async (page: Page, cdp: CDPSession) => {
  const insets = await cdp
    .send("Emulation.setSafeAreaInsetsOverride", {
      insets: { top: insetTop, bottom: insetBottom, left: 0, right: 0 },
    })
    .then(
      () => true,
      () => false,
    );

  await page.goto("/components/sheet");
  await page.evaluate(async () => {
    await Promise.all([customElements.whenDefined("gw-sheet"), customElements.whenDefined("gw-dialog")]);

    const under = document.createElement("button");

    under.id = "under";
    under.textContent = "Underneath";
    under.style.cssText = "position: fixed; inset: 0; z-index: 1000;";
    under.dataset.pressed = "0";
    under.addEventListener("click", () => {
      under.dataset.pressed = String(Number(under.dataset.pressed) + 1);
    });

    const sheet = (id: string, side: string) => {
      const element = document.createElement("gw-sheet");

      element.id = `touch-${id}`;
      element.setAttribute("side", side);
      element.setAttribute("heading", id);
      element.append(Object.assign(document.createElement("p"), { textContent: id }));

      return element;
    };

    const bottom = sheet("bottom", "bottom");

    // As tall as it may go, so the status bar is what stops it
    bottom.style.setProperty("--gw-sheet-height", "100vh");

    const start = sheet("start", "start");
    const settings = document.createElement("button");

    settings.id = "touch-settings";
    settings.textContent = "Settings";

    const dialog = document.createElement("gw-dialog");

    dialog.id = "touch-dialog";
    dialog.setAttribute("heading", "Settings");

    for (let line = 0; line < 60; line++) {
      dialog.append(Object.assign(document.createElement("p"), { textContent: `Line ${line}` }));
    }

    settings.addEventListener("click", () => {
      start.close();
      dialog.show();
    });
    start.append(settings);
    document.body.append(under, bottom, start, sheet("end", "end"), dialog);
  });

  return insets;
};

const isOpen = (page: Page, which: Which) =>
  page.evaluate((which) => {
    const root = document.querySelector(`#touch-${which}`)?.shadowRoot;

    return which === "dialog"
      ? root?.querySelector("dialog")?.open === true
      : root?.querySelector("[part=surface]:popover-open") != null;
  }, which);

/** Opens or closes one of the overlays from code. */
const call = (page: Page, which: Which, method: "show" | "close") =>
  page.evaluate(
    ({ which, method }) => {
      const overlay = [...document.querySelectorAll("gw-sheet"), ...document.querySelectorAll("gw-dialog")].find(
        (element) => element.id === `touch-${which}`,
      );

      if (method === "show") overlay?.show();
      else overlay?.close();
    },
    { which, method },
  );

const show = (page: Page, which: Which) => call(page, which, "show");

/** Where an element is on screen, failing the test when it isn't shown. */
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();

  if (box === null) throw new Error("It isn't on screen");

  return box;
};

const pressed = (page: Page) => page.locator("#under").getAttribute("data-pressed");

for (const which of ["bottom", "start", "end", "dialog"] as const) {
  test(`A tap outside closes the ${which} overlay, however far it drifts`, async ({ page, context }) => {
    const cdp = await context.newCDPSession(page);

    await setUp(page, cdp);

    // Still, a little drift, and enough for the browser to start a scroll
    for (const drift of [0, 6, 16, 40]) {
      await show(page, which);
      await expect.poll(() => isOpen(page, which)).toBe(true);
      await touch(cdp, outside[which].x, outside[which].y, drift, drift);
      await expect.poll(() => isOpen(page, which), { message: `drifting ${drift}px` }).toBe(false);
      // The page underneath never gets the tap, even once the overlay is gone
      await page.waitForTimeout(150);
      expect(await pressed(page)).toBe("0");
    }
  });
}

test("A button in a sheet that swaps it for the dialog leaves the dialog open", async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);

  await setUp(page, cdp);
  await show(page, "start");
  await expect.poll(() => isOpen(page, "start")).toBe(true);
  await page.locator("#touch-settings").tap();
  await expect.poll(() => isOpen(page, "dialog")).toBe(true);
  await page.waitForTimeout(300);
  expect(await isOpen(page, "dialog")).toBe(true);
  expect(await isOpen(page, "start")).toBe(false);
});

test("The dialog's body still scrolls by swiping", async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);

  await setUp(page, cdp);
  await show(page, "dialog");
  await expect.poll(() => isOpen(page, "dialog")).toBe(true);

  const body = page.locator("#touch-dialog").locator("[part=body]");
  const box = await boxOf(body);

  // Far enough to grow the sheet to its largest and carry on into the scroll
  await touch(cdp, box.x + box.width / 2, box.y + box.height - 20, 0, -600);
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await isOpen(page, "dialog")).toBe(true);
});

test("Sheets keep clear of the status bar", async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  const insets = await setUp(page, cdp);

  test.skip(!insets, "This Chromium can't set the safe areas");

  await show(page, "bottom");
  await expect.poll(() => isOpen(page, "bottom")).toBe(true);

  const surface = page.locator("#touch-bottom").locator("[part=surface]");

  await expect.poll(async () => (await boxOf(surface)).y).toBeGreaterThanOrEqual(insetTop - 0.5);
  // No empty band above its header: the header starts at the surface's top
  expect(
    await surface.evaluate((element) => parseFloat(getComputedStyle(element).paddingBlockStart)),
  ).toBe(0);
  await call(page, "bottom", "close");

  for (const which of ["start", "end"] as const) {
    await show(page, which);
    await expect.poll(() => isOpen(page, which)).toBe(true);

    const header = page.locator(`#touch-${which}`).locator("[part=header]");

    expect((await boxOf(header)).y).toBeGreaterThanOrEqual(insetTop - 0.5);
    await call(page, which, "close");
  }
});

test("A second finger on the scrim while dragging leaves the sheet open", async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);

  await setUp(page, cdp);
  await show(page, "bottom");
  await expect.poll(() => isOpen(page, "bottom")).toBe(true);

  const bar = await boxOf(page.locator("#touch-bottom").locator("[part=handle] > span"));
  const first = { id: 1, x: bar.x + bar.width / 2, y: bar.y + bar.height / 2 };
  const moved = { ...first, y: first.y + 30 };

  const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: (typeof first)[]) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });

  await send("touchStart", [first]);
  await send("touchMove", [moved]);
  await send("touchStart", [moved, { id: 2, ...outside.bottom }]);
  // The second lifts first
  await send("touchMove", [moved]);
  await send("touchEnd", []);
  await page.waitForTimeout(300);
  expect(await isOpen(page, "bottom")).toBe(true);
});

test("A press on a bar hidden from screen readers never focuses it", async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);

  await setUp(page, cdp);
  await show(page, "bottom");

  // Short content has one size, so its bar is only a hint that it drags
  const handle = page.locator("#touch-bottom").locator("[part=handle]");

  await expect(handle).toHaveAttribute("aria-hidden", "true");
  await handle.locator("span").click();
  await expect(handle).not.toBeFocused();
  await handle.locator("span").tap();
  await expect(handle).not.toBeFocused();
});
