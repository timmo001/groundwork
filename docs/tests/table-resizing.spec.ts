/**
 * The resize handles on the Table page, including the states a screenshot
 * of the whole page misses. Each run attaches the table at six points.
 *
 * @module
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

const frame = (page: Page) =>
  page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

/** Playwright's touchscreen only taps. Use Chromium's touch events for a drag. */
const drag = async (
  target: Locator,
  distance: number,
  touch: boolean,
  during?: () => Promise<void>,
) => {
  const page = target.page();
  const box = await target.boundingBox();

  if (!box) throw new Error("The drag target isn't shown");

  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const session = touch ? await page.context().newCDPSession(page) : undefined;

  if (session) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + distance, y }],
    });
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + distance, y, { steps: 4 });
  }

  await frame(page);
  await during?.();

  if (session) {
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await session.detach();
  } else {
    await page.mouse.up();
  }

  await frame(page);
};

for (const hasTouch of [false, true]) {
  test.describe(hasTouch ? "Touch" : "Mouse", () => {
    test.use({ hasTouch, reducedMotion: "reduce" });

    if (hasTouch) {
      test("A tap opens the resize menu without dismissing it", async ({ page }) => {
        await page.goto("/components/table");
        await page.evaluate(() => document.fonts.ready);

        const table = page.locator("#demo-table-resize gw-table");

        await table.locator("[part=resize-handle]").first().tap();
        await frame(page);
        await expect(table.getByRole("button", { name: "Wider", exact: true })).toBeVisible();
      });
    }

    for (const mode of ["light", "dark"] as const) {
      for (const dir of ["ltr", "rtl"] as const) {
        test(`Resize a column in ${mode} mode, ${dir}`, async ({ page }, info) => {
          await page.addInitScript((mode) => localStorage.setItem("blume-theme", mode), mode);
          await page.goto("/components/table");

          const table = page.locator("#demo-table-resize gw-table[resizable][scroll-edges]");
          const handles = table.locator("[part=resize-handle]");
          const headings = table.getByRole("columnheader");
          const heading = headings.nth(1);
          const handle = heading.locator("[part=resize-handle]");
          const separator = handle.getByRole("separator");
          const width = async () => Number(await separator.getAttribute("aria-valuenow"));
          const end = dir === "rtl" ? -1 : 1;

          const capture = async (state: string) => {
            await frame(page);
            await info.attach(state, {
              body: await table.screenshot(),
              contentType: "image/png",
            });
          };

          await expect(handle).toBeVisible();
          await page.locator("#demo-table-resize").evaluate((demo, mode) => {
            demo.setAttribute("data-gw-mode", mode);
          }, mode);
          await table.evaluate((element, dir) => {
            element.setAttribute("dir", dir);
            element.scrollIntoView({ block: "center", behavior: "instant" });
          }, dir);
          await page.evaluate(() => document.fonts.ready);
          await frame(page);

          const media = hasTouch
            ? "(pointer: coarse) and (hover: none)"
            : "(pointer: fine) and (hover: hover)";

          expect(await page.evaluate((query) => matchMedia(query).matches, media)).toBe(true);
          await expect(handles).toHaveCount(await headings.count());

          for (const size of await handles.evaluateAll((items) =>
            items.map((item) => {
              const { width, height } = item.getBoundingClientRect();

              return Math.min(width, height);
            }),
          )) {
            expect(size).toBeGreaterThanOrEqual(24);
          }

          const lines = () =>
            handles.evaluateAll((items) =>
              items.map((item) => {
                const line = item.shadowRoot?.querySelector("[part=line]");

                return line ? getComputedStyle(line).opacity : "";
              }),
            );

          const shown = Array<string>(await handles.count()).fill("1");

          await expect.poll(lines).toEqual(hasTouch ? shown : shown.map(() => "0"));
          await capture("At rest");
          await heading.hover();
          await expect.poll(lines).toEqual(shown);
          await capture("Heading row hovered");
          await page.mouse.move(0, 0);
          await heading.locator("[part=sort]").press("Tab");
          await expect(separator).toBeFocused();
          await expect(separator).toHaveRole("separator");
          await expect(separator).toHaveAccessibleName(
            `Resize ${await heading.locator(".label").innerText()}`,
          );
          await expect.poll(lines).toEqual(shown);
          await capture("Keyboard focus");

          const before = await width();
          const arrow = dir === "rtl" ? "ArrowLeft" : "ArrowRight";

          await page.keyboard.press(arrow);
          await frame(page);

          const step = (await width()) - before;

          expect(step).toBeGreaterThan(0);
          await page.keyboard.press(`Shift+${arrow}`);
          await frame(page);
          expect((await width()) - before - step).toBeGreaterThan(step);

          const menu = handle.locator("[part~=menu]");
          const wider = menu.getByRole("button", { name: "Wider", exact: true });

          await page.keyboard.press("Enter");
          await expect(wider).toBeVisible();
          await expect(menu.locator(":focus").first()).toBeVisible();
          await capture("Resize menu");

          const menuWidth = await width();

          if (hasTouch) await wider.tap();
          else await wider.click();

          await expect.poll(width).toBeGreaterThan(menuWidth);
          await expect(wider).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(wider).toBeHidden();

          const original = await width();
          const guide = table.locator("[part=resize-guide]");

          await drag(handle, end * 48, hasTouch, async () => {
            await expect(guide).toBeVisible();
            await expect(guide.locator("[part=resize-width]")).toHaveText(/^\d+$/);
            expect(await width()).toBeGreaterThan(original);
            await capture("Dragging");
            await page.keyboard.press("Escape");
          });
          await expect(guide).toBeHidden();
          expect(await width()).toBe(original);

          await drag(handle, -end * (await width()), hasTouch);
          expect(await width()).toBe(Number(await separator.getAttribute("aria-valuemin")));
          await capture("Minimum width");

          const label = await heading.locator(".label").evaluate((element) => {
            const range = document.createRange();

            range.selectNodeContents(element);

            return {
              text: range.getBoundingClientRect().width,
              box: element.getBoundingClientRect().width,
            };
          });

          expect(label.text).toBeLessThanOrEqual(label.box);

          const scroller = table.locator(".scroller");

          const left = await scroller.evaluate((element) => {
            if (element.scrollWidth <= element.clientWidth)
              throw new Error("The table fits its frame");

            return element.scrollLeft;
          });

          // Scrolling must move the other columns without losing the device
          // name or leaving its heading behind, even after a resize.
          const device = table.locator("[part=row]").first().getByRole("cell").first();
          const x = (item: Locator) => item.evaluate((cell) => cell.getBoundingClientRect().x);
          const start = await x(device);
          const identifier = await x(heading);

          await drag(heading, -end * 60, false);
          expect(await scroller.evaluate((element) => element.scrollLeft)).not.toBe(left);
          expect(await x(heading)).not.toBe(identifier);
          expect(await x(device)).toBeCloseTo(start);
          expect(await x(headings.first())).toBeCloseTo(start);
        });
      }
    }
  });
}
