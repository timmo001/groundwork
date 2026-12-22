/**
 * Direct Linux evdev input reader in Bun/TS: parses 24-byte `input_event`
 * structs from `/dev/input/event*` for clicks, scrolls and keys with no extra
 * dependencies and no root (the user only needs membership in the `input`
 * group). Applies privacy filtering so plain typing and password-manager
 * input are never kept in the log.
 *
 * @module
 */
import {
  closeSync,
  constants,
  openSync,
  readSync,
  readdirSync,
  readFileSync,
} from "node:fs";

import type { KeyLogMode } from "./video-perform-types.ts";

/** Linux `input_event` types from `<linux/input-event-codes.h>`. */
export const EV_KEY = 1;
export const EV_REL = 2;

/** Mouse button codes from `<linux/input-event-codes.h>`. */
export const BTN_LEFT = 272;
export const BTN_RIGHT = 273;
export const BTN_MIDDLE = 274;

/** Relative scroll wheel axes from `<linux/input-event-codes.h>`. */
export const REL_HWHEEL = 6;
export const REL_WHEEL = 8;

/** Size of `struct input_event` on 64-bit Linux (`timeval` 16B + type 2B + code 2B + value 4B). */
export const INPUT_EVENT_SIZE = 24;

/** Decoded Linux `input_event` struct. */
export interface RawInputEvent {
  readonly sec: number;
  readonly usec: number;
  readonly type: number;
  readonly code: number;
  readonly value: number;
}

/** Parses one 24-byte 64-bit Linux `input_event` at `offset` in `buffer`. */
export const parseInputEvent = (
  buffer: Uint8Array,
  offset = 0,
): RawInputEvent | undefined => {
  if (offset < 0 || offset + INPUT_EVENT_SIZE > buffer.byteLength) {
    return undefined;
  }

  const view = new DataView(
    buffer.buffer,
    buffer.byteOffset + offset,
    INPUT_EVENT_SIZE,
  );

  const sec = Number(view.getBigInt64(0, true));
  const usec = Number(view.getBigInt64(8, true));
  const type = view.getUint16(16, true);
  const code = view.getUint16(18, true);
  const value = view.getInt32(20, true);

  return { sec, usec, type, code, value };
};

/** Modifier key labels in canonical display order. */
export const modifierOrder = [
  "Ctrl",
  "Alt",
  "AltGr",
  "Shift",
  "Super",
] as const;

const modifierKeyCodes = new Map<number, (typeof modifierOrder)[number]>([
  [29, "Ctrl"], // KEY_LEFTCTRL
  [97, "Ctrl"], // KEY_RIGHTCTRL
  [42, "Shift"], // KEY_LEFTSHIFT
  [54, "Shift"], // KEY_RIGHTSHIFT
  [56, "Alt"], // KEY_LEFTALT
  [100, "AltGr"], // KEY_RIGHTALT, which types characters on many layouts
  [125, "Super"], // KEY_LEFTMETA
  [126, "Super"], // KEY_RIGHTMETA
]);

/** Non-text navigation and action keys shown in `shortcuts` mode even without modifiers. */
const actionKeyNames = new Map<number, string>([
  [1, "Esc"],
  [14, "Backspace"],
  [15, "Tab"],
  [28, "Enter"],
  [57, "Space"],
  [59, "F1"],
  [60, "F2"],
  [61, "F3"],
  [62, "F4"],
  [63, "F5"],
  [64, "F6"],
  [65, "F7"],
  [66, "F8"],
  [67, "F9"],
  [68, "F10"],
  [87, "F11"],
  [88, "F12"],
  [96, "Enter"], // KEY_KPENTER
  [102, "Home"],
  [103, "Up"],
  [104, "PgUp"],
  [105, "Left"],
  [106, "Right"],
  [107, "End"],
  [108, "Down"],
  [109, "PgDn"],
  [111, "Del"],
]);

/** Printable keys (US layout) shown when combined with a modifier, or in `--keys all` mode. */
const printableKeyNames = new Map<number, string>([
  [2, "1"],
  [3, "2"],
  [4, "3"],
  [5, "4"],
  [6, "5"],
  [7, "6"],
  [8, "7"],
  [9, "8"],
  [10, "9"],
  [11, "0"],
  [12, "-"],
  [13, "="],
  [16, "Q"],
  [17, "W"],
  [18, "E"],
  [19, "R"],
  [20, "T"],
  [21, "Y"],
  [22, "U"],
  [23, "I"],
  [24, "O"],
  [25, "P"],
  [26, "["],
  [27, "]"],
  [30, "A"],
  [31, "S"],
  [32, "D"],
  [33, "F"],
  [34, "G"],
  [35, "H"],
  [36, "J"],
  [37, "K"],
  [38, "L"],
  [39, ";"],
  [40, "'"],
  [41, "`"],
  [43, "\\"],
  [44, "Z"],
  [45, "X"],
  [46, "C"],
  [47, "V"],
  [48, "B"],
  [49, "N"],
  [50, "M"],
  [51, ","],
  [52, "."],
  [53, "/"],
]);

/** Returns the modifier label for an evdev keycode, if it is a modifier. */
export const evdevModifierName = (
  code: number,
): (typeof modifierOrder)[number] | undefined => modifierKeyCodes.get(code);

/** Returns a human-readable key cap label for an evdev keycode. */
export const evdevKeyName = (code: number): string | undefined =>
  modifierKeyCodes.get(code) ??
  actionKeyNames.get(code) ??
  printableKeyNames.get(code);

/** Returns the mouse button name for an evdev button code. */
export const evdevButtonName = (
  code: number,
): "left" | "right" | "middle" | undefined => {
  if (code === BTN_LEFT) return "left";

  if (code === BTN_RIGHT) return "right";

  if (code === BTN_MIDDLE) return "middle";

  return undefined;
};

const sensitiveWindowPattern =
  /\b(?:1password|bitwarden|keepass|keepassxc|polkit|pinentry|kwallet|seahorse|gpg|password|passphrase|auth|login|sign\s*in|vault|secret)\b/i;

/** Whether the focused window looks like a password prompt or vault, or isn't known. */
export const isSensitiveWindow = (
  windowInfo:
    | {
        readonly class?: string | undefined;
        readonly title?: string | undefined;
      }
    | undefined,
): boolean =>
  windowInfo === undefined ||
  sensitiveWindowPattern.test(windowInfo.class ?? "") ||
  sensitiveWindowPattern.test(windowInfo.title ?? "");

/**
 * Decides whether a non-modifier key press should be logged for the overlay.
 *
 * - `none`: never log keys.
 * - `shortcuts` (default): only log chords with `Ctrl`, `Alt` or `Super`, plus
 *   navigation/action keys (`Enter`, `Esc`, `Tab`, arrows, `F1..F12`, etc.).
 *   Plain typing (including anything typed into password fields) is never
 *   logged, nor is a character typed with `AltGr`.
 * - `all`: log printable keys too, unless the active window matches a
 *   sensitive prompt or password manager.
 */
export const shouldLogKeyPress = (options: {
  readonly code: number;
  readonly activeModifiers: ReadonlySet<string>;
  readonly mode: KeyLogMode;
  readonly sensitiveWindow: boolean;
}): boolean => {
  if (options.mode === "none") return false;

  if (options.sensitiveWindow) return false;

  if (modifierKeyCodes.has(options.code)) return false;

  if (actionKeyNames.has(options.code)) return true;

  if (!printableKeyNames.has(options.code)) return false;

  if (options.mode === "all") return true;

  return (
    options.activeModifiers.has("Ctrl") ||
    options.activeModifiers.has("Alt") ||
    options.activeModifiers.has("Super")
  );
};

/** Checks whether a Linux sysfs hex capability bitmap has `bit` set. */
export const hasCapabilityBit = (bitmapHex: string, bit: number): boolean => {
  const words = bitmapHex
    .trim()
    .split(/\s+/)
    .filter((word) => word !== "");

  if (words.length === 0 || bit < 0) return false;

  // On 64-bit Linux, each space-separated hex word in sysfs capabilities is 64 bits
  // (little-endian word order, with the lowest bits in the last word).
  const bitsPerWord = 64;
  const wordIndexFromRight = Math.floor(bit / bitsPerWord);
  const wordPos = words.length - 1 - wordIndexFromRight;

  if (wordPos < 0 || wordPos >= words.length) return false;

  const word = BigInt(`0x${words[wordPos] ?? "0"}`);
  const bitOffset = BigInt(bit % bitsPerWord);

  return ((word >> bitOffset) & 1n) === 1n;
};

/** Finds `/dev/input/event*` paths that report keyboard or mouse events. */
export const discoverInputDevices = (): readonly string[] => {
  let names: string[];

  try {
    names = readdirSync("/sys/class/input").filter((name) =>
      /^event\d+$/.test(name),
    );
  } catch {
    return [];
  }

  const devices: string[] = [];

  for (const name of names) {
    try {
      const evCaps = readFileSync(
        `/sys/class/input/${name}/device/capabilities/ev`,
        "utf8",
      );

      if (!hasCapabilityBit(evCaps, EV_KEY)) continue;

      const keyCaps = readFileSync(
        `/sys/class/input/${name}/device/capabilities/key`,
        "utf8",
      );

      // Keep keyboards (KEY_A = 30 or KEY_ENTER = 28) and mice/touchpads (BTN_LEFT = 272)
      const isKeyboard =
        hasCapabilityBit(keyCaps, 30) && hasCapabilityBit(keyCaps, 28);

      const isMouse = hasCapabilityBit(keyCaps, BTN_LEFT);

      if (isKeyboard || isMouse) {
        devices.push(`/dev/input/${name}`);
      }
    } catch {
      // Skip unreadable or virtual sysfs entries
    }
  }

  return devices.toSorted();
};

/** Callbacks invoked by `startEvdevReader` as input arrives. */
export interface EvdevCallbacks {
  readonly onButton: (
    button: "left" | "right" | "middle",
    pressed: boolean,
  ) => void;
  readonly onScroll: (axis: "vertical" | "horizontal", delta: number) => void;
  readonly onKey: (
    key: string,
    pressed: boolean,
    modifiers: readonly string[],
  ) => void;
}

/** Running evdev reader handle. */
export interface EvdevHandle {
  readonly deviceCount: number;
  readonly close: () => void;
}

/**
 * Opens readable keyboard/mouse `/dev/input/event*` devices in non-blocking
 * mode (`O_NONBLOCK`) and polls them on a short interval, decoding 24-byte
 * `input_event` structs to `callbacks`. Never blocks the event loop or thread
 * pool, so `close()` releases all file descriptors and lets Bun exit at once.
 */
export const startEvdevReader = (options: {
  readonly keyLogMode: KeyLogMode;
  readonly isSensitive: () => boolean;
  readonly callbacks: EvdevCallbacks;
}): EvdevHandle => {
  const paths = discoverInputDevices();
  const activeModifiers = new Set<string>();
  const fds: number[] = [];

  for (const devicePath of paths) {
    try {
      const fd = openSync(
        devicePath,
        constants.O_RDONLY | constants.O_NONBLOCK,
      );

      fds.push(fd);
    } catch {
      // Skip devices we cannot open
    }
  }

  const readBuf = new Uint8Array(INPUT_EVENT_SIZE * 32);

  const poll = () => {
    for (const fd of fds) {
      for (let reads = 0; reads < 8; reads += 1) {
        let bytesRead = 0;

        try {
          bytesRead = readSync(fd, readBuf, 0, readBuf.byteLength, null);
        } catch {
          // EAGAIN / EWOULDBLOCK when no events are queued
          break;
        }

        if (bytesRead < INPUT_EVENT_SIZE) break;

        for (
          let offset = 0;
          offset + INPUT_EVENT_SIZE <= bytesRead;
          offset += INPUT_EVENT_SIZE
        ) {
          const ev = parseInputEvent(readBuf, offset);

          if (ev === undefined) continue;

          if (ev.type === EV_REL) {
            if (ev.code === REL_WHEEL && ev.value !== 0) {
              options.callbacks.onScroll("vertical", ev.value);
            } else if (ev.code === REL_HWHEEL && ev.value !== 0) {
              options.callbacks.onScroll("horizontal", ev.value);
            }

            continue;
          }

          if (ev.type !== EV_KEY) continue;

          const button = evdevButtonName(ev.code);

          if (button !== undefined && (ev.value === 0 || ev.value === 1)) {
            options.callbacks.onButton(button, ev.value === 1);
            continue;
          }

          const mod = evdevModifierName(ev.code);

          if (mod !== undefined) {
            if (ev.value === 1) activeModifiers.add(mod);
            else if (ev.value === 0) activeModifiers.delete(mod);

            continue;
          }

          // Only handle initial press (value === 1); skip repeat (2) and release (0)
          if (ev.value !== 1) continue;

          if (
            !shouldLogKeyPress({
              code: ev.code,
              activeModifiers,
              mode: options.keyLogMode,
              sensitiveWindow: options.isSensitive(),
            })
          ) {
            continue;
          }

          const label = evdevKeyName(ev.code);

          if (label === undefined) continue;

          const orderedMods = modifierOrder.filter((m) =>
            activeModifiers.has(m),
          );

          options.callbacks.onKey(label, true, orderedMods);
        }

        if (bytesRead < readBuf.byteLength) break;
      }
    }
  };

  const timer = fds.length > 0 ? setInterval(poll, 16) : undefined;

  return {
    deviceCount: fds.length,
    close() {
      if (timer !== undefined) clearInterval(timer);

      for (const fd of fds) {
        try {
          closeSync(fd);
        } catch {
          // Ignore close errors
        }
      }
    },
  };
};
