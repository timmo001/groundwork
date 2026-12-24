/**
 * Tests for `followHost`: what a host's query parameters and messages do to
 * `themeBootScript` and `pageTheme`, against a fake page and local storage.
 * A value off the lists, or a message from anywhere but the parent, must
 * change nothing.
 *
 * @module
 */
import { afterEach, describe, expect, test } from "bun:test";
import { createContext, runInContext } from "node:vm";

import { themeBootScript, themeStorageKeys } from "./choices.ts";
import { pageTheme, type PageThemeOptions } from "./page.ts";

const key = "demo:theme";
const keys = themeStorageKeys(key);
const origin = "https://docs.example";

const options: PageThemeOptions = {
  key,
  defaultTheme: "base",
  followHost: true,
  themes: [
    { id: "base", name: "Base" },
    { id: "nord", name: "Nord" },
    { id: "latte", name: "Latte", mode: "light" },
  ],
};

// What the tests send: the message's shape, with values it shouldn't have
type Sent = { type?: string; theme?: string; mode?: string } | string;

interface Received {
  readonly data: Sent;
  readonly source: { readonly name: string };
  readonly origin: string;
}

/** A page with `stored` in local storage, at an address ending in `search`. */
const fakePage = (search: string, stored: Record<string, string>) => {
  const attributes = new Map<string, string>();
  const storage = new Map(Object.entries(stored));
  const listeners: ((event: Received) => void)[] = [];
  const parent = { name: "parent" };
  const location = { origin, search, href: `${origin}/embeds/demo/${search}` };
  const addresses: string[] = [];

  return {
    attributes,
    storage,
    parent,
    addresses,
    send: (data: Sent, from = parent, at = origin) => {
      for (const listener of listeners) {
        listener({ data, source: from, origin: at });
      }
    },
    globals: {
      location,
      history: {
        state: null,
        replaceState: (_state: null, _title: string, url: URL) => {
          addresses.push(url.href);
        },
      },
      window: {
        parent,
        addEventListener: (
          _type: string,
          listener: (event: Received) => void,
        ) => {
          listeners.push(listener);
        },
      },
      localStorage: {
        getItem: (item: string) => storage.get(item) ?? null,
        setItem: (item: string, value: string) => {
          storage.set(item, value);
        },
        removeItem: (item: string) => {
          storage.delete(item);
        },
      },
      matchMedia: () => ({ matches: false, addEventListener: () => {} }),
      document: {
        documentElement: {
          setAttribute: (name: string, value: string) => {
            attributes.set(name, String(value));
          },
          removeAttribute: (name: string) => {
            attributes.delete(name);
          },
        },
        getElementById: () => null,
        createElement: () => ({ id: "", textContent: "" }),
        head: { append: () => {} },
      },
    },
  };
};

const shown = (attributes: Map<string, string>) => [
  attributes.get("data-gw-theme"),
  attributes.get("data-gw-mode") ?? "auto",
];

const originals = new Map<string, PropertyDescriptor | undefined>();

const install = (globals: ReturnType<typeof fakePage>["globals"]) => {
  for (const [name, value] of Object.entries(globals)) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true });
  }
};

afterEach(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor === undefined) Reflect.deleteProperty(globalThis, name);
    else Object.defineProperty(globalThis, name, descriptor);
  }

  originals.clear();
});

const picked = { [keys.theme]: "nord", [keys.mode]: "light" };

const addresses: [string, string, Record<string, string>, string[]][] = [
  ["nothing", "", picked, ["nord", "light"]],
  [
    "a theme and mode",
    "?gw-theme=base&gw-mode=darker",
    picked,
    ["base", "darker"],
  ],
  ["only a mode", "?gw-mode=dark", picked, ["nord", "dark"]],
  [
    "a theme not offered",
    "?gw-theme=other&gw-mode=dark",
    picked,
    ["nord", "dark"],
  ],
  [
    "a mode the theme lacks",
    "?gw-theme=latte&gw-mode=dark",
    {},
    ["latte", "light"],
  ],
  [
    "hostile values",
    "?gw-theme=%22%3E%3Cscript%3E&gw-mode=__proto__",
    picked,
    ["nord", "light"],
  ],
  ["Auto as a mode", "?gw-mode=auto", picked, ["nord", "light"]],
];

describe("followHost from the address", () => {
  for (const [name, search, stored, expected] of addresses) {
    test(`the boot script and pageTheme take ${name}`, () => {
      const page = fakePage(search, stored);

      runInContext(
        themeBootScript(options),
        createContext({ ...page.globals, URLSearchParams }),
      );

      expect(shown(page.attributes)).toEqual(expected);

      page.attributes.clear();
      install(page.globals);
      pageTheme(options);

      expect(shown(page.attributes)).toEqual(expected);
      expect(Object.fromEntries(page.storage)).toEqual(stored);
    });
  }

  test("isn't read without followHost", () => {
    const page = fakePage("?gw-theme=base&gw-mode=darker", picked);
    const off = { ...options, followHost: false };

    runInContext(
      themeBootScript(off),
      createContext({ ...page.globals, URLSearchParams }),
    );

    expect(shown(page.attributes)).toEqual(["nord", "light"]);

    install(page.globals);
    pageTheme(off);
    page.send({ type: "gw-host-theme", theme: "base", mode: "dark" });

    expect(shown(page.attributes)).toEqual(["nord", "light"]);
  });
});

const host = { type: "gw-host-theme" };

const messages: [string, Sent, string[]][] = [
  [
    "a theme and mode",
    { ...host, theme: "base", mode: "darker" },
    ["base", "darker"],
  ],
  [
    "a theme not offered",
    { ...host, theme: "other", mode: "dark" },
    ["nord", "dark"],
  ],
  [
    "hostile values",
    { ...host, theme: "<img>", mode: "dark; x" },
    ["nord", "light"],
  ],
  ["another type", { type: "theme", theme: "base" }, ["nord", "light"]],
  ["no object", "gw-host-theme", ["nord", "light"]],
];

describe("followHost from a message", () => {
  for (const [name, data, expected] of messages) {
    test(`takes ${name} and saves nothing`, () => {
      const page = fakePage("", picked);

      install(page.globals);
      pageTheme(options);
      page.send(data);

      expect(shown(page.attributes)).toEqual(expected);
      expect(Object.fromEntries(page.storage)).toEqual(picked);
    });
  }

  test("ignores another origin and another window", () => {
    const page = fakePage("", picked);

    install(page.globals);
    pageTheme(options);
    page.send({ ...host, theme: "base" }, page.parent, "https://evil.example");
    page.send({ ...host, theme: "base" }, { name: "another" });

    expect(shown(page.attributes)).toEqual(["nord", "light"]);
  });

  test("a pick holds, is saved and leaves the address until the next message", () => {
    const page = fakePage("?gw-theme=base&gw-mode=dark&view=2", {});

    install(page.globals);

    const theme = pageTheme(options);

    theme.setTheme("nord");

    expect(shown(page.attributes)).toEqual(["nord", "dark"]);
    expect(page.storage.get(keys.theme)).toBe("nord");
    expect(page.addresses).toEqual([`${origin}/embeds/demo/?view=2`]);

    page.send({ ...host, theme: "latte", mode: "dark" });

    expect(shown(page.attributes)).toEqual(["latte", "light"]);
    expect(page.storage.get(keys.theme)).toBe("nord");
  });
});
