/**
 * No jumps on load: every docs page should keep its layout while the `gw-`
 * elements upgrade, so the cumulative layout shift stays near zero. A failure
 * lists what moved, with its y position and height before and after.
 *
 * @module
 */
import { expect, test } from "@playwright/test";
import { routes } from "./routes";

/**
 * The most a page may shift in total while it loads. Web guidance counts
 * 0.1 as good; this keeps well under it while allowing the sub-pixel text
 * reflow some pages show as the header settles.
 */
const limit = 0.025;

declare global {
  interface Window {
    gwShift: number;
    gwShifted: string[];
  }

  /** A layout-shift entry, which Chromium has but TypeScript's DOM types don't. */
  interface LayoutShift extends PerformanceEntry {
    readonly hadRecentInput: boolean;
    readonly value: number;
    readonly sources: readonly {
      readonly node: Node | null;
      readonly previousRect: DOMRectReadOnly;
      readonly currentRect: DOMRectReadOnly;
    }[];
  }

  var LayoutShift: { prototype: LayoutShift; new (): LayoutShift };
}

// Under a full parallel run, a web font can occasionally land late and nudge
// a text-only page; a retry tells that apart from a component that moves
// every time
test.describe.configure({ retries: 2 });

// A panel is chosen as the page is read, so a system other than the first
// panel's moves nothing under it when the switches' script arrives late
test.describe("the install switch on Windows", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  });

  test("starts on Windows before its script runs", async ({ page }) => {
    let release = () => {};

    const held = new Promise<void>((resolve) => {
      release = resolve;
    });

    await page.route("**/*.js", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/workflow/landing-pages", { waitUntil: "commit" });

    const install = page.locator("[data-gw-install]");
    const chosen = install.locator("[data-chosen]");
    const next = page.locator("h2", { hasText: "The stage" });

    await expect(chosen).toHaveAttribute("data-platform", "Windows");
    await expect(chosen).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    // From the switch to what follows it, wherever the page is scrolled to
    const gap = async () => {
      const from = await install.boundingBox();
      const to = await next.boundingBox();

      return (to?.y ?? 0) - (from?.y ?? 0);
    };

    const before = await gap();

    release();
    await expect(
      install.getByRole("radio", { name: "Windows" }),
    ).toBeChecked();

    expect(await gap()).toBeCloseTo(before, 0);
  });
});

for (const route of routes) {
  test(`${route} loads without layout shift`, async ({ page }) => {
    // A first visit caches the fonts, so the measured visit counts the
    // components upgrading rather than web fonts swapping in
    await page.goto(route, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    await page.addInitScript(() => {
      window.gwShift = 0;
      window.gwShifted = [];

      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry instanceof LayoutShift) || entry.hadRecentInput) continue;

          window.gwShift += entry.value;

          for (const { node, previousRect, currentRect } of entry.sources) {
            const element = node instanceof Element ? node : node?.parentElement;

            const describe = (item: Element) =>
              `${item.localName}${item.id ? `#${item.id}` : ""}`;

            const name = element
              ? `${element.parentElement ? `${describe(element.parentElement)} > ` : ""}${describe(element)} "${(element.textContent ?? "").trim().slice(0, 24)}"`
              : "?";

            window.gwShifted.push(
              `${name} ${previousRect.y | 0},${previousRect.height | 0} -> ${currentRect.y | 0},${currentRect.height | 0}`,
            );
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);

    const { shift, shifted } = await page.evaluate(() => ({
      shift: window.gwShift,
      shifted: window.gwShifted,
    }));

    expect(shift, shifted.join("\n")).toBeLessThanOrEqual(limit);
  });
}
