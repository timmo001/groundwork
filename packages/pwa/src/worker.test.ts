/**
 * Checks that a push's buttons each open their own page, and a tap on the
 * notification itself still opens the payload's link, that a picture never
 * holds a notification back or brings back one that's gone, and that a close
 * push takes back only the notifications it names.
 */
import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";

import type { PushClose, PushPayload } from "./push.ts";
import {
  pushNotification,
  servePush,
  type PushNotificationOptions,
  type PushWorkerScope,
  type ShellNotificationEvent,
  type ShellPushEvent,
  type ShellWindowClient,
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

/**
 * Taps a notification with one app window open, which behaves as Chromium's
 * does: a navigation replaces the window's client, and the old one can't be
 * focused after it. `navigation` is how the window answers `navigate()`.
 */
const tapWithWindow = async (
  navigation: "goes" | "goes but reports failure" | "is refused once",
  controlled = true,
) => {
  let click: Listener | undefined;
  let refused = false;
  let current = { id: "0", url: "https://app.local/" };
  const seen = { forward: false, windows: 1 };

  const move = (url: string) => {
    current = { id: String(Number(current.id) + 1), url };
  };

  const client = ({ id, url }: typeof current): ShellWindowClient => ({
    id,
    url,
    focus: async () => {
      if (id !== current.id) throw new TypeError("The client is inactive.");

      seen.forward = true;

      return {};
    },
    navigate: async (target) => {
      if (!controlled) throw new TypeError("Not the active service worker.");

      if (navigation === "is refused once" && !refused) {
        refused = true;
        setTimeout(() => move("https://app.local/elsewhere"), 20);

        throw new TypeError("Cannot navigate to URL");
      }

      if (navigation === "goes but reports failure") {
        setTimeout(() => move(target), 20);

        throw new TypeError("Cannot navigate to URL");
      }

      move(target);

      return client(current);
    },
  });

  servePush(
    {
      location: { href: "https://app.local/sw.js" },
      registration: {
        showNotification: async () => {},
        getNotifications: async () => [],
      },
      clients: {
        matchAll: async ({ includeUncontrolled }) =>
          controlled || includeUncontrolled ? [client(current)] : [],
        openWindow: async (url) => {
          seen.windows++;
          seen.forward = true;
          move(url);

          return null;
        },
      },
      addEventListener: (type: string, listener: Listener) => {
        if (type === "notificationclick") click = listener;
      },
    },
    { name: "App" },
  );

  const waits: Array<Promise<unknown>> = [];

  click?.(
    Object.assign(new Event("notificationclick"), {
      action: "",
      data: null,
      notification: { close: () => {}, data: payload },
      waitUntil: (promise: Promise<unknown>) => waits.push(promise),
    }),
  );

  await Promise.all(waits);

  return { ...seen, url: current.url };
};

describe("a tap with the app open", () => {
  const door = "https://app.local/?camera=door";

  test.each(["goes", "goes but reports failure", "is refused once"] as const)(
    "comes forward at its page when the navigation %s",
    async (navigation) => {
      expect(await tapWithWindow(navigation)).toEqual({
        forward: true,
        windows: 1,
        url: door,
      });
    },
  );

  test("a window the worker doesn't control gets a new one beside it", async () => {
    expect(await tapWithWindow("goes", false)).toEqual({
      forward: true,
      windows: 2,
      url: door,
    });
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

/** A worker under `/app/` whose picture requests wait to be answered. */
const pictureWorker = () => {
  let push: Listener | undefined;
  const shown: Array<PushNotificationOptions> = [];
  const showing = new Set<string>();

  const asked: Array<{
    readonly url: string;
    readonly shownBefore: number;
    readonly answer: (response: Response) => void;
  }> = [];

  const waits: Array<Promise<unknown>> = [];

  spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(
      (url: string | URL | Request) =>
        new Promise<Response>((answer) =>
          asked.push({
            url: new Request(url).url,
            shownBefore: shown.length,
            answer,
          }),
        ),
      { preconnect: () => {} },
    ),
  );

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
        showNotification: async (_title, options = {}) => {
          shown.push(options);
          showing.add(options.tag ?? "");
        },
        getNotifications: async ({ tag }) =>
          showing.has(tag) ? [{ close: () => showing.delete(tag) }] : [],
      },
      clients: { matchAll: async () => [], openWindow: async () => null },
      addEventListener,
    },
    { name: "App", scope: "/app/" },
    {
      show: (each) => {
        const { title, options } = pushNotification(each);

        return { title, options: { ...options, vibrate: [100] } };
      },
    },
  );

  return {
    shown,
    showing,
    asked,
    send: async (body: PushPayload | PushClose) => {
      push?.(
        Object.assign(new Event("push"), {
          notification: { close: () => {}, data: null },
          data: { text: () => JSON.stringify(body) },
          waitUntil: (promise: Promise<unknown>) => waits.push(promise),
        }),
      );

      await Bun.sleep(0);
    },
    /** Answers every picture request, then waits for the pushes to finish. */
    answer: async (status = 200, type = "image/png") => {
      for (const request of asked)
        request.answer(
          new Response(new Uint8Array([1, 2, 3]), {
            status,
            headers: { "content-type": type },
          }),
        );

      await Promise.all(waits);
    },
  };
};

describe("push pictures", () => {
  const door: PushPayload = {
    title: "Door",
    tag: "door",
    image: "alerts/1.jpg",
  };

  afterEach(() => {
    mock.restore();
  });

  test("shows before asking for the picture, then quietly with it", async () => {
    const worker = pictureWorker();

    await worker.send(door);
    await worker.answer();

    expect(worker.asked).toMatchObject([
      { url: "https://app.local/app/alerts/1.jpg", shownBefore: 1 },
    ]);
    expect(worker.shown).toMatchObject([
      { tag: "door", renotify: true, vibrate: [100] },
      {
        tag: "door",
        image: "data:image/png;base64,AQID",
        renotify: false,
        silent: true,
      },
    ]);
    expect(worker.shown[0]).not.toHaveProperty("image");
    expect(worker.shown[1]).not.toHaveProperty("vibrate");
  });

  test("one closed while its picture loads stays closed", async () => {
    const worker = pictureWorker();

    await worker.send(door);
    await worker.send({ close: ["door"] });
    await worker.answer();

    expect(worker.shown).toHaveLength(1);
  });

  test("a close that follows a push still waiting to show closes it", async () => {
    const worker = pictureWorker();

    await worker.send({ title: "Door", tag: "door" });
    // The first close's read holds the next show back
    await Promise.all([
      worker.send({ close: ["door"] }),
      worker.send({ title: "Bell", tag: "bell" }),
      worker.send({ close: ["bell"] }),
    ]);
    await worker.answer();

    expect(worker.showing).toEqual(new Set());
  });

  test("an older picture never lands on a newer push with its tag", async () => {
    const worker = pictureWorker();

    await worker.send(door);
    await worker.send({ title: "Door again", tag: "door" });
    await worker.answer();

    expect(worker.shown).toHaveLength(2);
  });

  test("without a tag each shows at once and replaces no other", async () => {
    const worker = pictureWorker();
    const untagged = { title: "Door", image: "alerts/1.jpg" };

    await worker.send(untagged);
    await worker.send(untagged);

    expect(worker.shown).toHaveLength(2);
    expect(worker.shown[0]?.tag).not.toBe(worker.shown[1]?.tag);
    expect(worker.shown[0]).not.toHaveProperty("renotify");
  });

  test("a failed picture leaves the alert as it was", async () => {
    for (const [status, type] of [
      [404, "image/png"],
      [200, "text/html"],
    ] as const) {
      const worker = pictureWorker();

      await worker.send(door);
      await worker.answer(status, type);

      expect(worker.shown).toHaveLength(1);
    }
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
