/**
 * Tests for `shortcutKey`: the keys it hands a page, and the ones it leaves
 * to fields, overlays, controls and the browser. Bun has no DOM, so each
 * event carries a path of stand-in elements that match by tag name, against
 * the module's own selectors. `within` needs a real element, so it isn't
 * covered here.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";
import { shortcutKey } from "./keys.js";

/** An element that matches a selector list by one of its names. */
class Stub extends EventTarget {
  readonly #names: readonly string[];

  constructor(...names: string[]) {
    super();
    this.#names = names;
  }

  matches(selector: string) {
    return selector
      .split(",")
      .some((part) => this.#names.includes(part.trim()));
  }
}

// `shortcutKey` keeps only the path's elements
Object.assign(globalThis, { Element: Stub });

const page = new Stub("body");

interface Press {
  readonly key: string;
  readonly path?: readonly Stub[];
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly shiftKey?: boolean;
  readonly handled?: boolean;
  readonly isComposing?: boolean;
}

const locations: Pick<
  KeyboardEvent,
  | "DOM_KEY_LOCATION_STANDARD"
  | "DOM_KEY_LOCATION_LEFT"
  | "DOM_KEY_LOCATION_RIGHT"
  | "DOM_KEY_LOCATION_NUMPAD"
> = {
  DOM_KEY_LOCATION_STANDARD: 0,
  DOM_KEY_LOCATION_LEFT: 1,
  DOM_KEY_LOCATION_RIGHT: 2,
  DOM_KEY_LOCATION_NUMPAD: 3,
};

/** A key press, as an `Event` with the fields a `KeyboardEvent` adds. */
const press = ({
  path = [page],
  handled = false,
  ...init
}: Press): KeyboardEvent => {
  const event = new Event("keydown", { cancelable: true });

  if (handled) event.preventDefault();

  return Object.assign(event, locations, {
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    isComposing: false,
    code: "",
    charCode: 0,
    keyCode: 0,
    location: 0,
    repeat: false,
    detail: 0,
    view: null,
    which: 0,
    getModifierState: () => false,
    initKeyboardEvent: () => undefined,
    initUIEvent: () => undefined,
    ...init,
    composedPath: () => [...path],
  });
};

describe("shortcutKey", () => {
  test("lowers a letter and keeps a symbol", () => {
    expect(shortcutKey(press({ key: "F", shiftKey: true }))).toBe("f");
    expect(shortcutKey(press({ key: "?" }))).toBe("?");
  });

  test("names Shift with an arrow", () => {
    expect(shortcutKey(press({ key: "ArrowLeft", shiftKey: true }))).toBe(
      "Shift+ArrowLeft",
    );
    expect(shortcutKey(press({ key: "ArrowLeft" }))).toBe("ArrowLeft");
  });

  test("leaves Ctrl, Cmd, Alt, handled and composing presses alone", () => {
    for (const flag of [
      "ctrlKey",
      "metaKey",
      "altKey",
      "handled",
      "isComposing",
    ]) {
      expect(shortcutKey(press({ key: "k", [flag]: true })), flag).toBe(
        undefined,
      );
    }
  });

  test("leaves fields and open overlays alone", () => {
    for (const name of ["textarea", "select", "gw-input", "gw-popover"]) {
      expect(
        shortcutKey(press({ key: "k", path: [new Stub(name), page] })),
        name,
      ).toBe(undefined);
    }
  });

  test("leaves the arrows to a control that moves with them", () => {
    const menu = new Stub("gw-menu-button");

    expect(shortcutKey(press({ key: "ArrowDown", path: [menu, page] }))).toBe(
      undefined,
    );
    expect(shortcutKey(press({ key: "k", path: [menu, page] }))).toBe("k");
  });

  test("leaves Space and Enter to a button", () => {
    const button = new Stub("button");

    expect(shortcutKey(press({ key: " ", path: [button, page] }))).toBe(
      undefined,
    );
    expect(shortcutKey(press({ key: "Enter", path: [button, page] }))).toBe(
      undefined,
    );
    expect(shortcutKey(press({ key: " " }))).toBe(" ");
  });

  test("drops single keys when they're off, but keeps Space and named keys", () => {
    const options = { singleKeys: false };

    expect(shortcutKey(press({ key: "k" }), options)).toBe(undefined);
    expect(shortcutKey(press({ key: " " }), options)).toBe(" ");
    expect(shortcutKey(press({ key: "Escape" }), options)).toBe("Escape");
  });

  test("leaves the context menu keys alone", () => {
    expect(shortcutKey(press({ key: "ContextMenu" }))).toBe(undefined);
    expect(shortcutKey(press({ key: "F10", shiftKey: true }))).toBe(undefined);
    expect(shortcutKey(press({ key: "F10" }))).toBe("F10");
  });

  test("leaves what ignore names alone", () => {
    const own = new Stub("my-player");

    expect(
      shortcutKey(press({ key: "k", path: [own, page] }), {
        ignore: "my-player",
      }),
    ).toBe(undefined);
  });
});
