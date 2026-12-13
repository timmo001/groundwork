/**
 * A tear model test for the shared store behind `storage-key` and
 * `@storage`: this tab reads and writes while another tab sets, removes and
 * clears the same localStorage, and this tab must always read what's there.
 * `mise run test` runs it.
 *
 * @module
 */
import { choice, expect, host, test, type Choice } from "@anomaly/tear/mbt";
import type { Json } from "./element.js";

type Value = "a" | "b" | null;

type Act =
  | {
      readonly tab: "here";
      readonly op: "set";
      readonly key: number;
      readonly value: Value;
    }
  | {
      readonly tab: "other";
      readonly op: "set";
      readonly key: number;
      readonly value: Value;
    }
  | { readonly tab: "other"; readonly op: "remove"; readonly key: number }
  | { readonly tab: "other"; readonly op: "clear" };

interface Snap {
  /** What this tab reads for each key, and what localStorage holds. */
  readonly read: readonly (Value | "unset")[];
  readonly stored: readonly (Value | "unset")[];
}

interface StorageLike {
  readonly getItem: (key: string) => string | null;
  readonly setItem: (key: string, value: string) => void;
  readonly removeItem: (key: string) => void;
  readonly clear: () => void;
}

const area = new Map<string, string>();

const local: StorageLike = {
  getItem: (key) => area.get(key) ?? null,
  setItem: (key, value) => void area.set(key, value),
  removeItem: (key) => void area.delete(key),
  clear: () => area.clear(),
};

const listeners: ((event: {
  key: string | null;
  newValue: string | null;
}) => void)[] = [];

// The browser's window, as far as the store reaches: its storage and events
Object.assign(globalThis, {
  window: {
    localStorage: local,
    sessionStorage: local,
    addEventListener: (_type: string, listener: (typeof listeners)[number]) =>
      listeners.push(listener),
  },
});

const { getStorage } = await import("./storage.js");

/** Each trial's keys are its own, since the store's cache outlives a trial. */
let trial = 0;

const keyOf = (prefix: string, key: number) => `${prefix}:${key}`;

const fromOther = (key: string | null, newValue: string | null) => {
  for (const listener of listeners) listener({ key, newValue });
};

/** A kept value as one of the model's, or `unset` for nothing or anything else. */
const asValue = (value: Json | undefined): Value | "unset" =>
  value === "a" || value === "b" || value === null ? value : "unset";

const tabs = host<{ readonly prefix: string }, Act, null, Snap>({
  open: () => {
    trial += 1;
    area.clear();

    return { prefix: `t${trial}` };
  },
  act: ({ prefix }, action) => {
    const store = getStorage("localStorage");

    if (action.tab === "here") {
      store.set(keyOf(prefix, action.key), action.value);
    } else if (action.op === "set") {
      const json = JSON.stringify(action.value);

      area.set(keyOf(prefix, action.key), json);
      fromOther(keyOf(prefix, action.key), json);
    } else if (action.op === "remove") {
      area.delete(keyOf(prefix, action.key));
      fromOther(keyOf(prefix, action.key), null);
    } else {
      area.clear();
      fromOther(null, null);
    }

    return null;
  },
  observe: ({ prefix }) => {
    const store = getStorage("localStorage");
    const keys = [0, 1].map((key) => keyOf(prefix, key));

    return {
      read: keys.map((key) => asValue(store.get(key))),
      stored: keys.map((key) => {
        const json = area.get(key);

        return asValue(json === undefined ? undefined : JSON.parse(json));
      }),
    };
  },
});

const values: readonly Value[] = ["a", "b", null];

export default test<Act, null, { tabs: typeof tabs }>({
  id: "shared-store",
  maxSteps: 10,
  hosts: { tabs },
  state: () => null,
  choices: (): Choice<Act>[] => [
    ...[0, 1].flatMap((key) => [
      ...values.map((value) =>
        choice<Act>({ tab: "here", op: "set", key, value }),
      ),
      ...values.map((value) =>
        choice<Act>({ tab: "other", op: "set", key, value }),
      ),
      choice<Act>({ tab: "other", op: "remove", key }),
    ]),
    choice<Act>({ tab: "other", op: "clear" }),
  ],
  act(w, action) {
    w.hosts.tabs.send(action);
  },
  check(w) {
    expect(w.snapshots.tabs.read, "reads-what-is-stored").toEqual(
      w.snapshots.tabs.stored,
    );
  },
});
