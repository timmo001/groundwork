/**
 * WCAG 2.2's Target Size (Minimum), 2.5.8, which the axe pass doesn't run:
 * every control in a docs example must be at least 24 by 24 CSS pixels, or
 * spaced so a 24px circle on it touches no other target. Links inside running
 * text are exempt, so the check covers controls. Size doesn't follow color,
 * so it runs once per page in the base theme, on a fine pointer, where
 * `--gw-target-min` is at its smallest.
 *
 * @module
 */
import { expect, test } from "@playwright/test";
import { routes } from "./routes";

/** The smallest target 2.5.8 allows, in CSS pixels. */
const minimum = 24;

for (const route of routes) {
  test(`${route} meets target size`, async ({ page }) => {
    await page.goto(route);
    await page.waitForLoadState("load");
    await page.evaluate(() => document.fonts.ready);

    const misses = await page.evaluate(async (minimum) => {
      const controls = [
        "a[href]",
        "button",
        "input:not([type=hidden])",
        "select",
        "textarea",
        "summary",
        '[role="button"]',
        '[role="checkbox"]',
        '[role="link"]',
        '[role="menuitem"]',
        '[role="menuitemcheckbox"]',
        '[role="menuitemradio"]',
        '[role="option"]',
        '[role="radio"]',
        '[role="slider"]',
        '[role="switch"]',
        '[role="tab"]',
      ].join(",");

      /** Every element under `root`, through open shadow roots. */
      const walk = function* (root: ParentNode): Generator<Element> {
        for (const element of root.querySelectorAll("*")) {
          yield element;

          if (element.shadowRoot) yield* walk(element.shadowRoot);
        }
      };

      /** The shadow host an element renders in, if any. */
      const hostOf = (element: Element) => {
        const root = element.getRootNode();

        return root instanceof ShadowRoot ? root.host : undefined;
      };

      const describe = (element: Element) => {
        const host = hostOf(element);

        const name = (
          element.getAttribute("aria-label") ??
          element.getAttribute("label") ??
          element.textContent ??
          ""
        )
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 32);

        return `${host ? `${host.localName} > ` : ""}${element.localName}${name ? ` "${name}"` : ""}`;
      };

      const shown = (element: Element, rect: DOMRect) =>
        rect.width > 0 &&
        rect.height > 0 &&
        element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
        !element.closest("[inert]");

      // A link in a sentence is exempt, as its size is set by the line of text
      const inline = (element: Element) =>
        element.localName === "a" && getComputedStyle(element).display === "inline";

      /**
       * The area that presses a control: a checkbox or radio's label presses
       * it too, so the larger of the two counts.
       */
      const area = (element: Element) => {
        const own = element.getBoundingClientRect();
        const labels = element instanceof HTMLInputElement ? [...(element.labels ?? [])] : [];

        return labels
          .map((label) => label.getBoundingClientRect())
          .reduce(
            (best, rect) => (rect.width * rect.height > best.width * best.height ? rect : best),
            own,
          );
      };

      const misses: { demo: string; target: string; size: string }[] = [];

      // A lazy picture far down the page hasn't loaded, so a button around it
      // has no size yet
      await Promise.all(
        [...document.querySelectorAll("gw-demo-frame.demo")].flatMap((demo) =>
          [...walk(demo)].flatMap((element) => {
            if (!(element instanceof HTMLImageElement)) return [];

            element.loading = "eager";

            return [element.decode().catch(() => undefined)];
          }),
        ),
      );

      // A picture that failed says so in its `error` event, just after
      await new Promise((resolve) => {
        setTimeout(resolve);
      });

      for (const demo of document.querySelectorAll("gw-demo-frame.demo")) {
        const targets = [...walk(demo)].flatMap((element) => {
          if (
            !element.matches(controls) ||
            element.matches(":disabled, [aria-disabled=true]") ||
            inline(element)
          ) {
            return [];
          }

          const rect = area(element);

          return shown(element, rect) ? [{ element, rect }] : [];
        });

        const small = (rect: DOMRect) => rect.width < minimum || rect.height < minimum;

        const center = (rect: DOMRect) => ({
          x: rect.x + rect.width / 2,
          y: rect.y + rect.height / 2,
        });

        // A target nested in another, such as a button in a labeled row,
        // isn't its neighbor
        const related = (a: Element, b: Element) =>
          a === b || a.contains(b) || b.contains(a) || hostOf(a) === b;

        for (const { element, rect } of targets) {
          if (!small(rect)) continue;

          const { x, y } = center(rect);

          // The spacing exception: a 24px circle on its center may not
          // reach another target, nor another small target's circle
          const crowded = targets.some((other) => {
            if (related(element, other.element)) return false;

            if (small(other.rect)) {
              const them = center(other.rect);

              return Math.hypot(them.x - x, them.y - y) < minimum;
            }

            const dx = Math.max(other.rect.left - x, 0, x - other.rect.right);
            const dy = Math.max(other.rect.top - y, 0, y - other.rect.bottom);

            return Math.hypot(dx, dy) < minimum / 2;
          });

          if (crowded) {
            misses.push({
              demo: demo.id || "demo",
              target: describe(element),
              size: `${rect.width.toFixed(1)}x${rect.height.toFixed(1)}`,
            });
          }
        }
      }

      return misses;
    }, minimum);

    expect(misses, JSON.stringify(misses, null, 2)).toEqual([]);
  });
}
