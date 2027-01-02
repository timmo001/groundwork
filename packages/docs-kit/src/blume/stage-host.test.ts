/**
 * Tests for the page's side of the stage messages. A message from another
 * origin, window or run must go nowhere, a change must never come back to the
 * frame that made it, and a late or reloaded frame must hear what it missed in
 * the order it happened.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import type { StagePageMessage } from "@timmo001/groundwork-tokens/stage";

import { stageHost, type StageEvent } from "./stage-host.ts";

const origin = "https://docs.example";
const start = 1798833600000;

/** A frame that keeps what it was sent. */
const fakeFrame = () => {
  const heard: StagePageMessage[] = [];

  return { window: {}, heard };
};

/** A stage of two frames, the first the lead. */
const stage = () => {
  const phone = fakeFrame();
  const computer = fakeFrame();
  const frames = [phone, computer];
  const said: string[] = [];

  const host = stageHost({
    origin,
    start,
    frames,
    lead: phone,
    windowOf: (frame) => frame.window,
    send: (frame, message) => {
      frame.heard.push(message);
    },
    onReady: () => {},
    onChange: (say) => {
      said.push(say);
    },
  });

  const hear = (
    from: { window: object },
    data: StageEvent["data"],
    at = origin,
  ) => host.receive({ data, source: from.window, origin: at });

  return { host, phone, computer, said, hear };
};

const ready = { type: "gw-stage-ready", start } as const;

const change = (what: string, at: number) =>
  ({
    type: "gw-stage-change",
    start,
    at,
    change: what,
    say: what,
  }) as const;

const heard = (frame: { heard: StagePageMessage[] }) =>
  frame.heard.map((message) =>
    message.type === "gw-stage-apply"
      ? `${String(message.change)}${message.replay ? " again" : ""}`
      : message.type.replace("gw-stage-", ""),
  );

describe("stageHost", () => {
  test("invites only the lead, and only before a change", () => {
    const { phone, computer, hear } = stage();

    hear(computer, ready);
    hear(phone, ready);

    expect(heard(computer)).toEqual([]);
    expect(heard(phone)).toEqual(["invite"]);
  });

  test("passes a change to the other frames, never back", () => {
    const { phone, computer, said, hear } = stage();

    hear(phone, ready);
    hear(computer, ready);
    hear(phone, change("play", start + 1));

    expect(heard(computer)).toEqual(["play"]);
    expect(heard(phone)).toEqual(["invite"]);
    expect(said).toEqual(["play"]);
  });

  test("ignores another origin, window, run or type", () => {
    const { phone, computer, said, hear } = stage();

    hear(computer, ready);
    hear(phone, change("origin", start), "https://other.example");
    hear({ window: {} }, change("window", start));
    hear(phone, { ...change("old", start), start: start - 1 });
    hear(phone, null);

    expect(heard(computer)).toEqual([]);
    expect(said).toEqual([]);
  });

  test("replays to a late frame in the order the changes were made", () => {
    const { phone, computer, hear } = stage();

    hear(phone, ready);
    hear(phone, change("second", start + 2));
    hear(phone, change("first", start + 1));
    hear(computer, ready);

    expect(heard(computer)).toEqual(["first again", "second again"]);
  });

  test("sends a reloading frame nothing, then all of it, its own too", () => {
    const { host, phone, computer, hear } = stage();

    hear(phone, ready);
    hear(computer, ready);
    hear(phone, change("mine", start + 1));
    host.dropped(phone);
    hear(computer, change("theirs", start + 2));
    phone.heard.length = 0;
    hear(phone, ready);

    expect(heard(phone)).toEqual(["mine again", "theirs again"]);
  });

  test("sends the page's own change to every ready frame and late ones", () => {
    const { host, phone, computer, hear } = stage();

    host.jump("early", start + 1);
    hear(phone, ready);

    // No invitation once something has changed
    expect(heard(phone)).toEqual(["early again"]);

    host.jump("now", start + 2);
    expect(heard(phone)).toEqual(["early again", "now"]);
    expect(heard(computer)).toEqual([]);

    hear(computer, ready);
    expect(heard(computer)).toEqual(["early again", "now again"]);

    host.jump("both", start + 3);
    expect(heard(phone).at(-1)).toBe("both");
    expect(heard(computer).at(-1)).toBe("both");
  });

  test("keeps a focus asked for early until the lead is ready", () => {
    const { host, phone, hear } = stage();

    host.focus();
    expect(heard(phone)).toEqual([]);

    hear(phone, ready);
    expect(heard(phone)).toEqual(["invite", "focus"]);
  });
});
