/**
 * `gw-table`'s scroll buttons on the Display page: with a mouse they scroll a
 * table that's too wide and stand in for its sideways scrollbar, and a touch
 * screen swipes instead, so it gets none.
 *
 * @module
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

const frame = (page: Page) =>
  page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

/** The resize demo's table, narrowed so its columns don't fit. */
const narrowTable = async (page: Page, dir: "ltr" | "rtl") => {
  await page.goto("/components/display");
  await page.evaluate(() => document.fonts.ready);

  const table = page.locator("#demo-table-resize gw-table[scroll-edges]");

  await table.evaluate((element, dir) => {
    element.setAttribute("dir", dir);
    element.style.width = "320px";
    element.scrollIntoView({ block: "center", behavior: "instant" });
  }, dir);
  await frame(page);

  return table;
};

/** How far the table is scrolled from its start, whichever way that is. */
const scrolled = (table: Locator) =>
  table.evaluate((element) =>
    Math.abs(element.shadowRoot?.querySelector(".scroller")?.scrollLeft ?? 0),
  );

for (const dir of ["ltr", "rtl"] as const) {
  test.describe("Mouse", () => {
    test.use({ reducedMotion: "reduce" });

    test(`The buttons scroll a table that's too wide, ${dir}`, async ({ page }) => {
      const table = await narrowTable(page, dir);
      const start = table.locator("[part~=scroll-start]");
      const end = table.locator("[part~=scroll-end]");

      await expect(end).toHaveCSS("opacity", "0");
      await table.hover();
      await expect(end).toHaveCSS("opacity", "1");
      await page.mouse.move(0, 0);
      await expect(end).toHaveCSS("opacity", "0");

      // Tab back to the button with the pointer still outside the table.
      await end.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(end.locator("button")).toBeFocused();
      await expect(end).toHaveCSS("opacity", "1");
      await expect(start).toBeHidden();
      // Each names and points the way it scrolls on screen
      await expect(
        table.getByRole("button", { name: dir === "rtl" ? "Scroll left" : "Scroll right" }),
      ).toBeVisible();

      // The buttons stand in for the sideways scrollbar
      expect(
        await table.evaluate((element) => {
          const scroller = element.shadowRoot?.querySelector(".scroller");

          return scroller === null || scroller === undefined
            ? -1
            : scroller.getBoundingClientRect().height -
                scroller.clientHeight -
                // Its border, top and bottom
                2 * parseFloat(getComputedStyle(scroller).borderTopWidth);
        }),
      ).toBeLessThanOrEqual(0);

      await end.click();
      await expect.poll(() => scrolled(table)).toBeGreaterThan(0);
      await expect(start).toBeVisible();

      await start.click();
      await expect.poll(() => scrolled(table)).toBe(0);
      await expect(start).toBeHidden();
    });

    test(`no-scroll-buttons leaves them out, ${dir}`, async ({ page }) => {
      const table = await narrowTable(page, dir);

      await table.evaluate((element) => element.setAttribute("no-scroll-buttons", ""));
      await frame(page);
      await expect(table.locator("[part~=scroll-button]")).toHaveCount(2);
      await expect(table.locator("[part~=scroll-end]")).toBeHidden();
    });
  });
}

test.describe("Touch", () => {
  test.use({ hasTouch: true, reducedMotion: "reduce" });

  test("A touch screen swipes, so it gets no buttons", async ({ page }) => {
    const table = await narrowTable(page, "ltr");

    expect(
      await page.evaluate(() => matchMedia("(pointer: coarse) and (hover: none)").matches),
    ).toBe(true);
    await expect(table.locator("[part~=scroll-end]")).toBeHidden();
  });
});
