/**
 * Tests for `confirmLeave` and the unload guard: leaving goes ahead at once
 * while nothing is unsaved, otherwise it asks once, keeps the changes when
 * the answer is to stay and puts every changed form back when it's to leave.
 * Bun has no DOM, so a bare `window` with its own `confirm` stands in, and
 * with no `gw-dialog` defined it asks through that.
 *
 * @module
 */
/// <reference types="bun" />
import { afterEach, expect, test } from "bun:test";

if (!("window" in globalThis))
  Reflect.set(globalThis, "window", new EventTarget());

if (!("HTMLElement" in globalThis))
  Reflect.set(globalThis, "HTMLElement", class {});

if (!("CSSStyleSheet" in globalThis)) {
  Reflect.set(
    globalThis,
    "CSSStyleSheet",
    class {
      replaceSync() {}
    },
  );
}

if (!("customElements" in globalThis)) {
  Reflect.set(globalThis, "customElements", { get: () => undefined });
}

const { DirtyState, confirmLeave, hasUnsavedChanges } =
  await import("./dirty.js");

let answer = false;
let asked = 0;

Reflect.set(window, "confirm", () => {
  asked += 1;

  return answer;
});

const made: { dispose: () => void }[] = [];

/** A form's DirtyState with unsaved changes, and how often it was discarded. */
const changed = () => {
  const discarded = { count: 0 };

  const state = new DirtyState<{ name: string }>({
    discard: () => {
      discarded.count += 1;
    },
  });

  made.push(state);
  state.start({ name: "Kitchen" });
  state.update({ name: "Hall" });

  return { state, discarded };
};

afterEach(() => {
  for (const state of made.splice(0)) state.dispose();
  asked = 0;
});

test("confirmLeave answers true at once with nothing unsaved", () => {
  const state = new DirtyState<number>();

  made.push(state);
  state.start(1);

  expect(confirmLeave()).toBe(true);
  expect(asked).toBe(0);
});

test("staying keeps the changes", async () => {
  const { state, discarded } = changed();

  answer = false;

  expect(await confirmLeave()).toBe(false);
  expect(state.dirty).toBe(true);
  expect(discarded.count).toBe(0);
});

test("leaving discards every changed form, once", async () => {
  const first = changed();
  const second = changed();

  answer = true;

  const asking = [
    Promise.resolve(confirmLeave()),
    Promise.resolve(confirmLeave()),
  ];

  expect(await Promise.all(asking)).toEqual([true, true]);
  expect(asked).toBe(1);
  expect(first.state.dirty || second.state.dirty).toBe(false);
  expect([first.discarded.count, second.discarded.count]).toEqual([1, 1]);
  expect(hasUnsavedChanges()).toBe(false);
});

test("saving clears it, and a disposed form stops counting", () => {
  const { state } = changed();

  state.markClean();
  expect(state.dirty).toBe(false);

  state.update({ name: "Office" });
  expect(hasUnsavedChanges()).toBe(true);

  state.dispose();
  expect(hasUnsavedChanges()).toBe(false);
});

test("closing the tab is held only while something is unsaved", () => {
  const unload = () => {
    const event = new Event("beforeunload", { cancelable: true });

    window.dispatchEvent(event);

    return event.defaultPrevented;
  };

  const { state } = changed();

  expect(unload()).toBe(true);

  state.markClean();
  expect(unload()).toBe(false);
});
