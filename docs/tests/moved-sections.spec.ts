/**
 * Every section that moved when a page was split still lands: a link to the
 * old page and anchor, such as the `Docs:` links in published ui releases,
 * ends on the new page, at its section when it names one.
 *
 * @module
 */
import { expect, test } from "@playwright/test";
import movedSections from "../moved-sections.ts";

for (const [page, sections] of Object.entries(movedSections)) {
  test.describe(page, () => {
    for (const [anchor, to] of Object.entries(sections)) {
      test(`#${anchor} goes to ${to}`, async ({ page: tab }) => {
        const [path = "", hash] = to.split("#");

        await tab.goto(`${page}#${anchor}`);
        await expect(tab).toHaveURL((url) => url.pathname.replace(/\/$/, "") === path);

        if (hash !== undefined) {
          expect(new URL(tab.url()).hash).toBe(`#${hash}`);
          await expect(tab.locator(`[id="${hash}"]`)).toHaveCount(1);
        }
      });
    }
  });
}

test("A section that stayed isn't sent away", async ({ page }) => {
  await page.goto("/components/overlays#closing");
  await expect(page).toHaveURL(/\/components\/overlays\/?#closing$/);
});
