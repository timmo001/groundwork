/**
 * Tests for `watchVersion` without a browser: a refused call reloads the page
 * once per version, every refusal meanwhile shares that move, and a page
 * still refused after its reload goes stale instead of looping.
 *
 * @module
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { versionMismatchStatus, watchVersion } from "./update.ts";

const saved = {
  sessionStorage: globalThis.sessionStorage,
  location: globalThis.location,
  window: globalThis.window,
  document: globalThis.document,
};

let reloads = 0;
let staleEvents = 0;
let store = new Map<string, string>();

beforeEach(() => {
  reloads = 0;
  staleEvents = 0;
  store = new Map();
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
    location: { reload: () => reloads++ },
    document: { querySelector: () => null },
    window: {
      dispatchEvent: (event: Event) => {
        if (event.type === "gw-version-stale") staleEvents++;

        return true;
      },
    },
  });
});

afterEach(() => {
  Object.assign(globalThis, saved);
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const refused = () => new Response("{}", { status: versionMismatchStatus });

describe("watchVersion", () => {
  test("sends the version header only when the page has a version", () => {
    expect(watchVersion({ app: "Kestrel", version: "1.0.0" }).headers).toEqual({
      "x-kestrel-version": "1.0.0",
    });
    expect(watchVersion({ app: "kestrel" }).headers).toEqual({});
  });

  test("only a 426 counts as a mismatch", async () => {
    const watch = watchVersion({ app: "kestrel", version: "1.0.0" });

    expect(watch.check(new Response("", { status: 409 }))).toBe(false);
    await settle();
    expect(reloads).toBe(0);
  });

  test("many refusals reload the page once", async () => {
    const watch = watchVersion({ app: "kestrel", version: "1.0.0" });

    for (let index = 0; index < 5; index++)
      expect(watch.check(refused())).toBe(true);
    await settle();

    expect(reloads).toBe(1);
    expect(watch.stale()).toBe(false);
  });

  test("a page still refused after its reload goes stale, without reloading", async () => {
    watchVersion({ app: "kestrel", version: "1.0.0" }).mismatched();
    await settle();

    let onStale = 0;

    const afterReload = watchVersion({
      app: "kestrel",
      version: "1.0.0",
      onStale: () => onStale++,
    });

    afterReload.mismatched();
    afterReload.mismatched();
    await settle();

    expect(reloads).toBe(1);
    expect(afterReload.stale()).toBe(true);
    expect(onStale).toBe(1);
    expect(staleEvents).toBe(1);
  });

  test("a page that can't remember a reload goes stale at once", async () => {
    // As where the browser blocks storage: reading the global throws
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      get: () => {
        throw new Error("The operation is insecure");
      },
    });

    let onStale = 0;

    const watch = watchVersion({
      app: "kestrel",
      version: "1.0.0",
      onStale: () => onStale++,
    });

    try {
      expect(watch.check(refused())).toBe(true);
      await settle();

      expect(reloads).toBe(0);
      expect(watch.stale()).toBe(true);
      expect(onStale).toBe(1);
      expect(staleEvents).toBe(1);
    } finally {
      // afterEach can only assign the saved one back over a plain property
      Object.defineProperty(globalThis, "sessionStorage", {
        configurable: true,
        writable: true,
        value: undefined,
      });
    }
  });

  test("a new version gets its own reload", async () => {
    watchVersion({ app: "kestrel", version: "1.0.0" }).mismatched();
    await settle();
    watchVersion({ app: "kestrel", version: "1.1.0" }).mismatched();
    await settle();

    expect(reloads).toBe(2);
  });
});
