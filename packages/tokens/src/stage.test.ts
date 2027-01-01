/**
 * Tests for `joinStage`'s side of the stage messages, against a fake frame. A
 * message from another origin or window, or from before a Reset, must change
 * nothing, and a change that came from the page must not go back to it.
 *
 * @module
 */
import { afterEach, describe, expect, test } from "bun:test";

import {
  joinStage,
  type StageDemoMessage,
  type StagePageMessage,
} from "./stage.ts";

const origin = "https://docs.example";
const start = 1798833600000;

/** A window a message can come from. */
interface Sender {
  readonly postMessage: (message: StageDemoMessage, to: string) => void;
}

interface Received {
  readonly data: StagePageMessage | { type: string; start: number } | null;
  readonly source: Sender;
  readonly origin: string;
}

const originals = new Map<string, PropertyDescriptor | undefined>();

/** A demo frame at an address ending in `search`. */
const fakeFrame = (search: string) => {
  const listeners = new Set<(event: Received) => void>();
  const sent: [StageDemoMessage, string][] = [];

  const parent = {
    postMessage: (message: StageDemoMessage, to: string) => {
      sent.push([message, to]);
    },
  };

  const globals = {
    location: { origin, search },
    window: {
      parent,
      addEventListener: (
        _type: string,
        listener: (event: Received) => void,
      ) => {
        listeners.add(listener);
      },
      removeEventListener: (
        _type: string,
        listener: (event: Received) => void,
      ) => {
        listeners.delete(listener);
      },
    },
  };

  for (const [name, value] of Object.entries(globals)) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true });
  }

  return {
    sent,
    window: globals.window,
    send: (data: Received["data"], source: Sender = parent, from = origin) => {
      for (const listener of listeners) {
        listener({ data, source, origin: from });
      }
    },
  };
};

afterEach(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor === undefined) Reflect.deleteProperty(globalThis, name);
    else Object.defineProperty(globalThis, name, descriptor);
  }

  originals.clear();
});

const staged = `?gw-stage=phone&gw-stage-start=${start}`;

const apply: StagePageMessage = {
  type: "gw-stage-apply",
  start,
  at: start + 5,
  change: "play",
  replay: false,
};

/** A joined demo that keeps what it was asked to apply. */
const join = (echo = false) => {
  const frame = fakeFrame(staged);
  const applied: string[] = [];

  const stage = joinStage<string>({
    apply: (change) => {
      applied.push(change);

      // A demo whose own change listener runs as the change is made
      if (echo) stage?.changed(change, "Playing.");

      return null;
    },
    first: () => null,
  });

  return { frame, applied, stage };
};

describe("joinStage", () => {
  test("isn't on a stage without both parameters and a parent", () => {
    const options = { apply: () => null, first: () => null };

    for (const search of [
      "",
      "?gw-stage=phone",
      "?gw-stage-start=5",
      "?gw-stage=phone&gw-stage-start=",
    ]) {
      fakeFrame(search);
      expect(joinStage(options)).toBeUndefined();
    }

    const alone = fakeFrame(staged);

    Object.assign(alone.window, { parent: alone.window });
    expect(joinStage(options)).toBeUndefined();
  });

  test("sends its messages to its own origin with the run's start", () => {
    const { frame, stage } = join();

    stage?.ready();
    stage?.changed("pause", "Paused.", start + 9);

    expect(stage?.name).toBe("phone");
    expect(frame.sent).toEqual([
      [{ type: "gw-stage-ready", start }, origin],
      [
        {
          type: "gw-stage-change",
          start,
          at: start + 9,
          change: "pause",
          say: "Paused.",
        },
        origin,
      ],
    ]);
  });

  test("ignores another origin, window, start or type", () => {
    const { frame, applied } = join();

    frame.send(apply, undefined, "https://other.example");
    frame.send(apply, { postMessage: () => {} });
    frame.send({ ...apply, start: start - 1 });
    frame.send({ type: "gw-stage-later", start });
    frame.send(null);
    expect(applied).toEqual([]);

    frame.send(apply);
    expect(applied).toEqual(["play"]);
  });

  test("never sends back a change that came from the page", () => {
    const { frame, stage } = join(true);

    frame.send(apply);
    expect(frame.sent).toEqual([]);

    // The visitor's next press still goes
    stage?.changed("pause", "Paused.");
    expect(frame.sent).toHaveLength(1);
  });

  test("hears nothing after leaving", () => {
    const { frame, applied, stage } = join();

    stage?.leave();
    frame.send(apply);
    stage?.changed("pause", "Paused.");

    expect(applied).toEqual([]);
    expect(frame.sent).toEqual([]);
  });
});
