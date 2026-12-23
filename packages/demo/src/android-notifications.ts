/**
 * The Android demo's Notifications page. The phone shows its own pushes
 * through the shell's real code, so only the last card needs a server.
 *
 * @module
 */
import type { PushPayload } from "@timmo001/groundwork-pwa/push";
import { Option, Schema } from "effect";

import {
  clock,
  demoCard,
  reachable,
  serverCard,
  type DemoCard,
  type DemoContext,
} from "./android-card.ts";

const DemoAction = Schema.Struct({
  path: Schema.String,
  body: Schema.NullOr(Schema.Record(Schema.String, Schema.Json)),
  status: Schema.Number,
  at: Schema.Number,
});

type DemoAction = Schema.Schema.Type<typeof DemoAction>;

const Phone = Schema.Struct({ sdk: Schema.Number });

const notificationsOff = "Notifications are off for this app.";

const sent = "Sent. Pull down from the top of the screen to see it.";

const inPage = "Shown at the top of the page.";

/**
 * Asks from the press, and says so on the card when the answer is no. A
 * browser tab has no service worker to post with, so `notify` shows in the
 * page there and nothing is asked.
 */
const allowed = async (context: DemoContext, card: DemoCard) => {
  if (!context.mobile.shell) return true;

  if ((await context.mobile.requestNotifications()) === "granted") return true;

  card.show("refused", notificationsOff, { settings: "notifications" });

  return false;
};

/** A push from the phone itself, or a `PushClose`, shown by the shell. */
const showPush = async (context: DemoContext, payload: Schema.Json) => {
  if (!(await context.mobile.call("showPush", Schema.Boolean, { payload })))
    throw new Error("The phone couldn't post it.");
};

const answerCard = (context: DemoContext) => {
  let sentAt = 0;

  const card = demoCard(context, {
    heading: "Answer from the notification",
    text: "Press Approve or type a reply without opening the app.",
    uses: ["answerInPlace", "actions[].request", "actions[].reply"],
    actions: [
      {
        label: "Send one to approve",
        primary: true,
        shell: true,
        press: () =>
          send("Sent. Answer it from the notification.", {
            title: "Apply firmware 1.21?",
            body: "Approve it, or reply.",
            link: "notifications",
            tag: "approve",
            actions: [
              { title: "Approve", request: { path: "push/action" } },
              {
                title: "Reply",
                request: { path: "push/action" },
                reply: { placeholder: "Say something" },
              },
            ],
          }),
      },
      {
        label: "Send one that fails",
        shell: true,
        press: () =>
          send("Sent. Press Approve on it to see it fail.", {
            title: "This answer won't go through",
            body: "Press Approve.",
            link: "notifications",
            tag: "fails",
            actions: [{ title: "Approve", request: { path: "push/fail" } }],
          }),
      },
    ],
  });

  const send = async (
    words: string,
    payload: Schema.Json & Pick<PushPayload, "title">,
  ) => {
    if (!(await allowed(context, card))) return;

    sentAt = Date.now();
    await showPush(context, payload);
    card.show("waiting", words);
  };

  const answered = ({ path, body, status, at }: DemoAction) => {
    const reply = body?.["reply"];
    const what = Schema.is(Schema.String)(reply) ? `"${reply}"` : "Approve";

    if (status >= 200 && status < 300 && !path.endsWith("fail"))
      card.show("received", `Last answer: ${what}, ${clock(at)}`);
    else
      card.show(
        "failed",
        `${what} was turned down (${status}), ${clock(at)}. The notification says it couldn't send.`,
      );
  };

  const decodeAction = Schema.decodeUnknownOption(DemoAction);

  context.onMessage((name, data) => {
    if (name !== "demoAction") return;

    Option.map(decodeAction(data), answered);
  });

  // Ones answered while the page was closed
  context.onShow(() => {
    if (!context.mobile.shell) return;

    void context.mobile
      .call("demoActions", Schema.Array(DemoAction))
      .then(([last]) => {
        if (last !== undefined && last.at > sentAt) answered(last);
      });
  });

  return card.element;
};

const sendCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Send a notification",
    text: "Tap it and the app opens at the page it names.",
    uses: ["mobile.notify", "level: passive", "actions[].link", "onNotice"],
    actions: [
      {
        label: "Send one",
        primary: true,
        press: async () => {
          const granted =
            context.mobile.shell &&
            (await context.mobile.requestNotifications()) === "granted";

          // Refused or not, `notify` hands it to `onNotice` when it can't post
          await context.mobile.notify({
            heading: "Firmware 1.21 is ready",
            body: "Apply it from Updates when it suits you.",
            tone: "info",
            tag: "firmware",
            link: "notifications",
          });

          if (!context.mobile.shell) card.show("done", inPage);
          else if (granted) card.show("done", sent);
          else
            card.show(
              "refused",
              "Notifications are off, so it shows at the top of the page instead.",
              { settings: "notifications" },
            );
        },
      },
      {
        label: "A quiet one",
        shell: true,
        press: async () => {
          if (!(await allowed(context, card))) return;

          await showPush(context, {
            title: "A quiet one",
            body: "No sound and no pop-up.",
            link: "notifications",
            tag: "quiet",
            level: "passive",
          });
          card.show("done", "Sent quietly. It's only in the shade.");
        },
      },
      {
        label: "With buttons",
        shell: true,
        press: async () => {
          if (!(await allowed(context, card))) return;

          await showPush(context, {
            title: "Where to?",
            body: "Each button opens a page of its own.",
            tag: "buttons",
            actions: [
              { title: "Camera", link: "camera" },
              { title: "Sample app", link: "sample" },
              { title: "Notifications", link: "notifications" },
            ],
          });
          card.show("done", sent);
        },
      },
    ],
  });

  return card.element;
};

const stackCard = (context: DemoContext) => {
  let updates = 0;
  let added = 0;

  const card = demoCard(context, {
    heading: "Replace it or add another",
    text: "One with the same tag takes the last one's place. One without stacks up.",
    uses: ["mobile.notify", "tag"],
    actions: [
      {
        label: "Update one",
        press: async () => {
          if (!(await allowed(context, card))) return;

          updates += 1;
          await context.mobile.notify({
            heading: `Update ${updates}`,
            body: "Takes the last update's place.",
            tag: "replaced",
            link: "notifications",
          });
          card.show(
            "done",
            context.mobile.shell
              ? `Sent update ${updates}. Only the last one shows.`
              : inPage,
          );
        },
      },
      {
        label: "Add another",
        press: async () => {
          if (!(await allowed(context, card))) return;

          added += 1;
          await context.mobile.notify({
            heading: `Another one, number ${added}`,
            body: "Stays beside the others.",
            link: "notifications",
          });
          card.show(
            "done",
            context.mobile.shell
              ? `Sent number ${added}. Each one stays.`
              : inPage,
          );
        },
      },
    ],
  });

  return card.element;
};

const steps = 10;

const liveCard = (context: DemoContext) => {
  let timer: ReturnType<typeof setInterval> | undefined;
  let note = "";

  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };

  const update = (
    title: string,
    ongoing: NonNullable<PushPayload["ongoing"]>,
  ) =>
    showPush(context, {
      title,
      link: "notifications",
      ongoing: { ...ongoing },
    });

  const download = async (value: number) => {
    const done = value === steps;

    await update("Downloading firmware 1.21", {
      id: "demo",
      status: done ? "Done" : `${value * (100 / steps)}%`,
      progress: { value, max: steps },
      done,
    });

    if (done) {
      stop();
      card.show("done", `Download finished.${note}`);
    } else card.show("running", `Download, ${value} of ${steps}.${note}`);
  };

  const card = demoCard(context, {
    heading: "Show progress as it happens",
    text: "A Live Update in the status bar from Android 16, a plain ongoing notification before.",
    uses: ["ongoing.progress", "ongoing.started", "ongoing.cancel"],
    actions: [
      {
        label: "Start a download",
        primary: true,
        shell: true,
        press: async () => {
          if (!(await allowed(context, card))) return;

          let value = 0;

          stop();
          await download(value);
          timer = setInterval(() => {
            value += 1;
            void download(value);
          }, 1_000);
        },
      },
      {
        label: "With a timer",
        shell: true,
        press: async () => {
          if (!(await allowed(context, card))) return;

          stop();
          // Without this the download's progress bar stays on the timer
          await update("", { id: "demo", status: "", cancel: true });
          await update("Backing up", {
            id: "demo",
            status: "Working",
            started: Date.now(),
          });
          card.show("running", `Timing a backup, with no end in sight.${note}`);
        },
      },
      {
        label: "Stop",
        shell: true,
        press: async () => {
          stop();
          await update("", { id: "demo", status: "", cancel: true });
          card.show("canceled", "Stopped and taken away.", {
            badge: "Stopped",
          });
        },
      },
    ],
  });

  if (context.mobile.shell)
    void context.mobile.call("phone", Phone).then(({ sdk }) => {
      if (sdk < 36) note = " This Android shows it as a plain notification.";
    });

  return card.element;
};

const takeBackCard = (context: DemoContext) => {
  let later: ReturnType<typeof setTimeout> | undefined;

  const card = demoCard(context, {
    heading: "Take one back",
    text: "A notification that goes away by itself, or when it's no longer needed.",
    uses: ["expires", "PushClose { close: [tag] }"],
    actions: [
      {
        label: "Expires in 15 seconds",
        shell: true,
        press: async () => {
          if (!(await allowed(context, card))) return;

          const expires = Date.now() + 15_000;

          clearTimeout(later);
          await showPush(context, {
            title: "Gone in 15 seconds",
            link: "notifications",
            tag: "expires",
            expires,
          });
          card.show("waiting", `It leaves at ${clock(expires)}.`);
          later = setTimeout(
            () => card.show("done", `It left at ${clock(expires)}.`),
            15_000,
          );
        },
      },
      {
        label: "Send, then take back",
        shell: true,
        press: async () => {
          if (!(await allowed(context, card))) return;

          clearTimeout(later);
          await showPush(context, {
            title: "Taking this back in 5 seconds",
            link: "notifications",
            tag: "recall",
          });
          card.show("waiting", "Sent. It's taken back in 5 seconds.");
          later = setTimeout(() => {
            void showPush(context, { close: ["recall"] }).then(() =>
              card.show("done", "Taken back."),
            );
          }, 5_000);
        },
      },
    ],
  });

  return card.element;
};

const clientKey = "gw-demo-push-client";

const clientId = () => {
  const kept = localStorage.getItem(clientKey) ?? crypto.randomUUID();

  localStorage.setItem(clientKey, kept);

  return kept;
};

const pushCard = (context: DemoContext) => {
  const options = () => {
    const service = context.server();

    if (service === undefined) throw new Error("Set the demo's server first.");

    return {
      service,
      client: {
        id: clientId(),
        name: "Groundwork demo",
        platform: "android" as const,
      },
    };
  };

  const answering = async () => {
    const { service } = options();

    if (!(await reachable(service)))
      throw new Error("The server didn't answer. Is bun run serve running?");

    return service;
  };

  const card = demoCard(context, {
    heading: "Push from a server",
    text: "Turn it on, close the app and the server's notification still arrives.",
    uses: [
      "mobile.subscribePush",
      "mobile.unsubscribePush",
      "mobile.pushState",
      "image",
    ],
    actions: [
      {
        label: "Turn push on",
        primary: true,
        shell: true,
        server: true,
        press: async () => {
          await answering();

          if (!(await allowed(context, card))) return;

          const state = await context.mobile.subscribePush(options());

          if (state === "subscribed") card.show("done", "Push is on.");
          else if (state === "denied")
            card.show("refused", notificationsOff, {
              settings: "notifications",
            });
          else if (state === "unsupported")
            card.show("unavailable", "This phone has no push service to use.");
          else
            card.show(
              "failed",
              "Push wasn't turned on. Check the phone's connection and try again.",
            );
        },
      },
      {
        label: "Send one in 10 seconds",
        shell: true,
        server: true,
        press: async () => {
          const service = await answering();

          const response = await fetch(new URL("push/test?delay=10", service), {
            method: "POST",
          });

          const { subscriptions } = Schema.decodeUnknownSync(
            Schema.Struct({ subscriptions: Schema.Number }),
          )(await response.json());

          if (subscriptions === 0)
            card.show(
              "failed",
              "The server has nowhere to send it. Turn push on first.",
            );
          else
            card.show(
              "waiting",
              "It's sent in 10 seconds. Close the app to see it arrive.",
            );
        },
      },
      {
        label: "With a picture",
        shell: true,
        server: true,
        press: async () => {
          const service = await answering();

          if (!(await allowed(context, card))) return;

          await showPush(context, {
            title: "With a picture",
            body: "Expand it to see it large.",
            link: "notifications",
            tag: "picture",
            image: new URL("picture.png", service).href,
          });
          card.show("done", sent);
        },
      },
      {
        label: "Turn push off",
        shell: true,
        server: true,
        press: async () => {
          await context.mobile.unsubscribePush(options());
          card.show("done", "Push is off.");
        },
      },
    ],
  });

  context.onShow(() => {
    if (!context.mobile.shell || context.server() === undefined) return;

    void context.mobile.pushState().then((state) => {
      if (state === "subscribed") card.show("done", "Push is on.");
      else if (state === "denied")
        card.show("refused", notificationsOff, { settings: "notifications" });
    });
  });

  return card.element;
};

export const notificationCards = (context: DemoContext) => [
  answerCard(context),
  sendCard(context),
  stackCard(context),
  liveCard(context),
  takeBackCard(context),
  pushCard(context),
  serverCard(context),
];
