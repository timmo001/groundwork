/**
 * WCAG 2.2's Dragging Movements, 2.5.7, which the axe pass doesn't run:
 * everything in the docs examples that moves by dragging must also work with
 * a single pointer, without a drag. Each draggable component is listed here
 * with that other way, and its check presses it once and expects the same
 * result a drag gives. A component with no other way yet is a known miss,
 * linked to the issue that fixes it.
 *
 * @module
 */
import { expect, test, type Page } from "@playwright/test";

/** A draggable component, with how it works without a drag. */
interface Draggable {
  /** The component. */
  readonly name: string;
  /** The page with its example. */
  readonly route: string;
  /** What a single pointer does instead of a drag. */
  readonly alternative: string;
  /** Presses that other way once and checks it did what the drag does. */
  readonly check?: (page: Page) => Promise<void>;
  /** The issue that gives it one, for a component with no other way yet. */
  readonly issue?: string;
}

/** Clicks a slider's track near `at` (0 to 1) and checks its value moved toward it. */
const clickTrack = async (page: Page, selector: string, at: number) => {
  const slider = page.locator(selector).first();
  const before = Number(await slider.inputValue());
  const box = await slider.boundingBox();

  expect(box, `${selector} isn't shown`).not.toBeNull();

  if (box === null) return;

  await slider.click({ position: { x: box.width * at, y: box.height / 2 } });

  const after = Number(await slider.inputValue());

  expect(after, `${selector} stayed at ${before}`).not.toBe(before);
  expect(Math.sign(after - before)).toBe(at > 0.5 ? 1 : -1);
};

const draggables: readonly Draggable[] = [
  // The table's vertical thumb stands in for the browser's scrollbar.
  // Dragging the headings adds a shortcut to native horizontal scrolling,
  // which still has its scrollbar. Only resizing needs a separate alternative.
  {
    name: "gw-table",
    route: "/components/table",
    alternative: "pressing a handle and then Wider widens the column",
    check: async (page) => {
      const table = page.locator("#demo-table-resize gw-table");
      const heading = table.getByRole("columnheader").first();
      const width = () => heading.evaluate((cell) => cell.getBoundingClientRect().width);

      await heading.locator("[part=resize-handle]").click();

      const wider = table.getByRole("button", { name: "Wider", exact: true });

      await expect(wider).toBeVisible({ timeout: 15_000 });

      const before = await width();

      await wider.click();
      await expect.poll(width).toBeGreaterThan(before);
    },
  },
  {
    name: "gw-resize-handle",
    route: "/components/resize-handle",
    alternative: "pressing the handle and then Wider widens its panel",
    check: async (page) => {
      const demo = page.locator("#demo-resize-handle");
      const handle = demo.locator("gw-resize-handle");
      const panel = demo.locator("gw-card").first();
      const width = () => panel.evaluate((card) => card.getBoundingClientRect().width);
      const before = await width();

      await handle.click();

      const wider = handle.getByRole("button", { name: "Wider", exact: true });

      await expect(wider).toBeVisible({ timeout: 15_000 });
      await wider.click();
      await expect.poll(width).toBeGreaterThan(before);
    },
  },
  {
    name: "gw-range",
    route: "/components/settings-controls",
    alternative: "a click on the track moves the thumb there",
    check: (page) => clickTrack(page, '#demo-range gw-range input[type="range"]', 0.9),
  },
  {
    name: "gw-volume",
    route: "/components/volume",
    alternative: "a click on its slider's track sets the volume there",
    check: (page) =>
      clickTrack(page, '#demo-volume gw-volume[mode="inline"] input[type="range"]', 0.1),
  },
  {
    name: "gw-row scroll",
    route: "/components/stack-row-and-grid",
    alternative: "the › and ‹ buttons scroll it a view at a time",
    check: async (page) => {
      const row = page.locator("#demo-row-scroll gw-row[scroll]").first();
      const first = row.locator("gw-button").first();
      const before = await first.boundingBox();

      await row.getByRole("button", { name: "Scroll right" }).click();

      await expect
        .poll(async () => (await first.boundingBox())?.x)
        .toBeLessThan(before?.x ?? 0);
    },
  },
  {
    name: "gw-sortable",
    route: "/components/sortable-list",
    alternative: "pressing a handle and then Move down moves its item down one place",
    check: async (page) => {
      const list = page.locator("#demo-sortable gw-sortable");

      const firstTwo = async () =>
        (await list.locator("[part=label]").allTextContents()).slice(0, 2);

      const [first, second] = await firstTwo();

      await list.getByRole("button", { name: `Move ${first}`, exact: true }).click();

      const down = list.getByRole("button", { name: "Move down", exact: true });

      await expect(down).toBeVisible({ timeout: 15_000 });
      await down.click();
      await expect.poll(firstTwo).toEqual([second, first]);
    },
  },
];

for (const { name, route, alternative, check, issue } of draggables) {
  test(`${name} works without dragging: ${alternative}`, async ({ page }) => {
    test.fixme(check === undefined, `Known miss, fixed by ${issue}`);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    await page.waitForLoadState("load");
    await page.evaluate(() => document.fonts.ready);
    await check?.(page);
  });
}
