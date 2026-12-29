/**
 * Checks that a push's buttons each open their own page, and a tap on the
 * notification itself still opens the payload's link, that a relative
 * picture resolves against the app's scope, and that a close push takes back
 * only the notifications it names.
 */
import { describe, expect, test } from "bun:test";

import type { PushClose, PushPayload } from "./push.ts";
import {
  pushNotification,
  servePush,
  type PushWorkerScope,
  type ShellNotificationEvent,
  type ShellPushEvent,
} from "./worker.ts";

const payload: PushPayload = {
  title: "Person at the door",
  link: "./?camera=door",
  actions: [
    { title: "Live", link: "./?camera=door" },
    { title: "Recording", link: "recordings?camera=door" },
  ],
};

type Listener = (event: ShellNotificationEvent & ShellPushEvent) => void;

/** Taps a notification for `notificationPayload`, on the button named `action` or on itself for none, and returns the page opened. */
const tap = async (
  action: string,
  notificationPayload: PushPayload = payload,
) => {
  let click: Listener | undefined;
  let opened: string | undefined;
  const waits: Array<Promise<unknown>> = [];

  function addEventListener(
    type: "push",
    listener: (event: ShellPushEvent) => void,
  ): void;
  function addEventListener(
    type: "notificationclick",
    listener: (event: ShellNotificationEvent) => void,
  ): void;
  function addEventListener(type: string, listener: Listener) {
    if (type === "notificationclick") click = listener;
  }

  const scope: PushWorkerScope = {
    location: { href: "https://app.local/sw.js" },
    registration: {
      showNotification: async () => {},
      getNotifications: async () => [],
    },
    clients: {
      matchAll: async () => [],
      openWindow: async (url) => {
        opened = url;

        return null;
      },
    },
    addEventListener,
  };

  servePush(scope, { name: "App" });

  click?.(
    Object.assign(new Event("notificationclick"), {
      action,
      data: null,
      notification: { close: () => {}, data: notificationPayload },
      waitUntil: (promise: Promise<unknown>) => waits.push(promise),
    }),
  );

  await Promise.all(waits);

  return opened;
};

describe("push buttons", () => {
  test("each shows under its place in actions", () => {
    expect(pushNotification(payload).options.actions).toEqual([
      { action: "0", title: "Live" },
      { action: "1", title: "Recording" },
    ]);
  });

  test("a button opens its own page and a tap the payload's", async () => {
    expect(await tap("1")).toBe("https://app.local/recordings?camera=door");
    expect(await tap("")).toBe("https://app.local/?camera=door");
  });

  test("a request-only action falls back to the payload link on the web", async () => {
    const requestPayload: PushPayload = {
      title: "Approve deploy?",
      link: "./inbox/1",
      actions: [{ title: "Approve", request: { path: "/api/approve" } }],
    };

    expect(pushNotification(requestPayload).options.actions).toEqual([
      { action: "0", title: "Approve" },
    ]);
    expect(await tap("0", requestPayload)).toBe("https://app.local/inbox/1");
    expect(
      await tap("0", {
        title: "Approve deploy?",
        actions: [{ title: "Approve", request: { path: "/api/approve" } }],
      }),
    ).toBe("https://app.local/");
  });
});

describe("push tags", () => {
  const ongoing = { id: "export", status: "Saving" };

  test("one that replaces another alerts again, unless it's an update", () => {
    const renotify = (push: Omit<PushPayload, "title">) =>
      pushNotification({ title: "Door", ...push }).options.renotify;

    expect(renotify({ tag: "door" })).toBe(true);
    expect(renotify({ tag: "door", level: "alert" })).toBe(true);
    expect(renotify({ tag: "door", level: "passive" })).toBe(false);
    expect(renotify({ ongoing })).toBe(false);
    expect(renotify({ ongoing, level: "alert" })).toBe(true);
    expect(renotify({ ongoing, level: "passive" })).toBe(false);
  });

  test("without a tag it's left out, as a browser would refuse it", () => {
    for (const push of [{}, { tag: "" }])
      expect(
        pushNotification({ title: "Door", ...push }).options,
      ).not.toHaveProperty("renotify");
  });
});

describe("push pictures", () => {
  test("a relative picture resolves against the app's scope", async () => {
    let push: Listener | undefined;
    let shown: string | undefined;
    const waits: Array<Promise<unknown>> = [];

    function addEventListener(
      type: "push",
      listener: (event: ShellPushEvent) => void,
    ): void;
    function addEventListener(
      type: "notificationclick",
      listener: (event: ShellNotificationEvent) => void,
    ): void;
    function addEventListener(type: string, listener: Listener) {
      if (type === "push") push = listener;
    }

    servePush(
      {
        location: { href: "https://app.local/app/sw.js" },
        registration: {
          showNotification: async (_title, options) => {
            shown = options?.image;
          },
          getNotifications: async () => [],
        },
        clients: { matchAll: async () => [], openWindow: async () => null },
        addEventListener,
      },
      { name: "App", scope: "/app/" },
    );

    push?.(
      Object.assign(new Event("push"), {
        notification: { close: () => {}, data: null },
        data: {
          text: () =>
            JSON.stringify({ title: payload.title, image: "alerts/1.jpg" }),
        },
        waitUntil: (promise: Promise<unknown>) => waits.push(promise),
      }),
    );

    await Promise.all(waits);

    expect(shown).toBe("https://app.local/app/alerts/1.jpg");
  });
});

/** Sends `body` to a worker showing notifications with `tags`, and returns the tags left and what was shown. */
const pushTo = async (
  tags: ReadonlyArray<string>,
  body: PushPayload | PushClose,
) => {
  let push: Listener | undefined;
  const showing = [...tags];
  const shown: Array<string | undefined> = [];
  const waits: Array<Promise<unknown>> = [];

  function addEventListener(
    type: "push",
    listener: (event: ShellPushEvent) => void,
  ): void;
  function addEventListener(
    type: "notificationclick",
    listener: (event: ShellNotificationEvent) => void,
  ): void;
  function addEventListener(type: string, listener: Listener) {
    if (type === "push") push = listener;
  }

  servePush(
    {
      location: { href: "https://app.local/sw.js" },
      registration: {
        showNotification: async (_title, options) => {
          shown.push(options?.tag);
        },
        getNotifications: async ({ tag }) =>
          showing.flatMap((each) =>
            each === tag
              ? [
                  {
                    close: () => {
                      showing.splice(showing.indexOf(tag), 1);
                    },
                  },
                ]
              : [],
          ),
      },
      clients: { matchAll: async () => [], openWindow: async () => null },
      addEventListener,
    },
    { name: "App" },
  );

  push?.(
    Object.assign(new Event("push"), {
      notification: { close: () => {}, data: null },
      data: { text: () => JSON.stringify(body) },
      waitUntil: (promise: Promise<unknown>) => waits.push(promise),
    }),
  );

  await Promise.all(waits);

  return { left: showing, shown };
};

describe("taking notifications back", () => {
  test("a close push closes each tagged notification and leaves the rest", async () => {
    expect(
      await pushTo(["prompt:1", "task:2", "task:3"], {
        close: ["prompt:1", "task:3", "gone"],
      }),
    ).toEqual({ left: ["task:2"], shown: [] });
  });

  test("canceled ongoing work closes its own notification and shows none", async () => {
    expect(
      await pushTo(["build", "deploy"], {
        title: "Build",
        ongoing: { id: "build", status: "Canceled", cancel: true },
      }),
    ).toEqual({ left: ["deploy"], shown: [] });
  });

  test("a payload still shows, closing nothing", async () => {
    expect(await pushTo(["build"], { title: "Build", tag: "deploy" })).toEqual({
      left: ["build"],
      shown: ["deploy"],
    });
  });
});
