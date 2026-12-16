/**
 * Tests for `themeBootScript`, the inline script that applies a stored pick
 * before the first paint. It runs in `node:vm` against a fake local storage
 * and document, since a throw there leaves the page unthemed.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";
import { createContext, runInContext } from "node:vm";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";

import {
  androidStorageKeys,
  appThemeStorageKey,
  omarchyStorageKeys,
  themeBootScript,
  themeStorageKeys,
  type ThemeBootOptions,
} from "./choices.ts";

const key = "site:theme";
const keys = themeStorageKeys(key);
const options: ThemeBootOptions = { key, defaultTheme: "base" };

type Storage = "blocked" | { readonly getItem: (key: string) => string | null };

interface Page {
  readonly attributes: Map<string, string>;
  readonly styles: { id: string; textContent: string }[];
}

/** Runs the script on a fresh page with `storage` as its local storage. */
const boot = (storage: Storage, bootOptions = options): Page => {
  const attributes = new Map<string, string>();
  const styles: Page["styles"] = [];

  const document = {
    documentElement: {
      setAttribute: (name: string, value: string) => {
        attributes.set(name, String(value));
      },
      removeAttribute: (name: string) => {
        attributes.delete(name);
      },
    },
    head: {
      append: (element: Page["styles"][number]) => {
        styles.push(element);
      },
    },
    createElement: () => ({ id: "", textContent: "" }),
  };

  // A sandboxed frame or blocked cookies throw on reading `localStorage`
  const context =
    storage === "blocked"
      ? Object.defineProperty({ document }, "localStorage", {
          get: () => {
            throw new Error("SecurityError");
          },
        })
      : { document, localStorage: storage };

  runInContext(themeBootScript(bootOptions), createContext(context));

  return { attributes, styles };
};

const stored = (entries: Record<string, string>): Storage => ({
  getItem: (item) =>
    (Object.hasOwn(entries, item) ? entries[item] : null) ?? null,
});

describe("themeBootScript", () => {
  test("starts on the defaults with nothing stored", () => {
    const page = boot(stored({}));

    expect(page.attributes.get("data-gw-theme")).toBe("base");
    expect(page.attributes.has("data-gw-mode")).toBe(false);
    expect(page.styles).toEqual([]);

    expect(
      boot(stored({}), { ...options, defaultMode: "darker" }).attributes.get(
        "data-gw-mode",
      ),
    ).toBe("darker");
  });

  test("applies a stored theme and mode", () => {
    const page = boot(stored({ [keys.theme]: "slate", [keys.mode]: "light" }));

    expect(page.attributes.get("data-gw-theme")).toBe("slate");
    expect(page.attributes.get("data-gw-mode")).toBe("light");
  });

  test("a stored auto clears a non-auto default mode", () => {
    const page = boot(stored({ [keys.mode]: "auto" }), {
      ...options,
      defaultMode: "dark",
    });

    expect(page.attributes.has("data-gw-mode")).toBe(false);
  });

  test("puts a picked custom, Omarchy or Android theme's cached CSS in place", () => {
    const cases = [
      ["custom", keys.css, "gw-custom-theme"],
      ["omarchy", omarchyStorageKeys(key).css, "gw-omarchy-theme"],
      ["android", androidStorageKeys(key).css, "gw-android-theme"],
    ] as const;

    for (const [id, cssKey, styleId] of cases) {
      const page = boot(
        stored({ [keys.theme]: id, [keys.mode]: "dark", [cssKey]: ":root{}" }),
      );

      expect(page.attributes.get("data-gw-theme")).toBe(id);
      expect(page.attributes.get("data-gw-mode")).toBe("dark");
      expect(page.styles).toEqual([{ id: styleId, textContent: ":root{}" }]);
    }
  });

  test("falls back to the default theme and mode when a picked theme's CSS has gone", () => {
    for (const id of ["custom", "omarchy", "android"]) {
      const page = boot(stored({ [keys.theme]: id, [keys.mode]: "light" }), {
        ...options,
        defaultMode: "dark",
      });

      expect(page.attributes.get("data-gw-theme")).toBe("base");
      expect(page.attributes.get("data-gw-mode")).toBe("dark");
      expect(page.styles).toEqual([]);
    }
  });

  test("puts an app theme's cached CSS in place, and leaves an uncached one to pageTheme", () => {
    const cached = boot(
      stored({
        [keys.theme]: "issues",
        [appThemeStorageKey(key, "issues")]: ":root{}",
      }),
    );

    expect(cached.attributes.get("data-gw-theme")).toBe("issues");
    expect(cached.styles).toEqual([
      { id: "gw-app-theme-issues", textContent: ":root{}" },
    ]);

    const uncached = boot(stored({ [keys.theme]: "issues" }));

    expect(uncached.attributes.get("data-gw-theme")).toBe("issues");
    expect(uncached.styles).toEqual([]);
  });

  test("a stored id named like an object property isn't taken for a system theme", () => {
    const page = boot(stored({ [keys.theme]: "toString" }));

    expect(page.attributes.get("data-gw-theme")).toBe("toString");
    expect(page.styles).toEqual([]);
  });

  test("starts on the defaults when local storage is blocked or throws", () => {
    const throwing: Storage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
    };

    for (const storage of ["blocked", throwing] as const) {
      const page = boot(storage, { ...options, defaultMode: "light" });

      expect(page.attributes.get("data-gw-theme")).toBe("base");
      expect(page.attributes.get("data-gw-mode")).toBe("light");
    }
  });
});

/** Stored values from the ones the script knows, junk and nothing at all. */
const value = gen.option(
  gen.oneOf(
    gen.constantFrom(
      "auto",
      "dark",
      "custom",
      "omarchy",
      "android",
      "slate",
      "__proto__",
      "constructor",
      "",
      "{",
    ),
    gen.string({ maxLength: 6 }),
  ),
);

const allKeys = [
  keys.mode,
  keys.theme,
  keys.css,
  omarchyStorageKeys(key).css,
  androidStorageKeys(key).css,
] as const;

propTest(
  "any stored values still leave the page on a theme",
  property(gen.array(value, { minLength: 5, maxLength: 5 }), (values) => {
    const entries = Object.fromEntries(
      allKeys.flatMap((item, at) => {
        const entry = values[at];

        return entry === undefined || entry === null ? [] : [[item, entry]];
      }),
    );

    const page = boot(stored(entries));
    const theme = page.attributes.get("data-gw-theme");

    expect(theme === entries[keys.theme] || theme === "base").toBe(true);

    // A system theme without its CSS never shows
    if (["custom", "omarchy", "android"].includes(theme ?? "")) {
      expect(page.styles.length).toBe(1);
    }
  }),
);
