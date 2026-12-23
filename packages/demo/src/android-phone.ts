/**
 * The Android demo's This phone page: the versions it runs on, the app's own
 * requests in both directions, its build settings, what can't be shown here
 * and the docs.
 *
 * @module
 */
import { h } from "@timmo001/groundwork-ui";
import { Schema } from "effect";

import { clock, demoCard, type DemoContext } from "./android-card.ts";

const Phone = Schema.Struct({
  android: Schema.String,
  sdk: Schema.Number,
  model: Schema.String,
  app: Schema.String,
});

const Sent = Schema.Struct({ at: Schema.Number });

const isSent = Schema.is(Sent);

const appCard = (context: DemoContext) => {
  const facts = h("gw-facts");

  const card = demoCard(context, {
    heading: "This app",
    text: "The page is built into the app, so it opens without a network.",
    uses: ["mobile.info", "WebViewAssetLoader"],
    preview: [h("div", { class: "demo-preview" }, facts)],
    actions: [],
  });

  const read = async () => {
    const { info } = context.mobile;

    if (!context.mobile.shell || info === undefined) {
      card.show("unavailable", "This is a browser, not the app.");

      return;
    }

    const phone = await context.mobile.call("phone", Phone);

    facts.items = [
      {
        label: "Android",
        value: `${phone.android} (API ${phone.sdk})`,
      },
      { label: "Phone", value: phone.model },
      { label: "App", value: phone.app },
      { label: "Shell", value: info.version },
      { label: "Build", value: info.dev ? "Debug" : "Release" },
    ];
    card.show("done", `Running in the shell ${info.version}.`, {
      badge: "Running",
    });
  };

  context.onShow(() => void read());

  return card.element;
};

const askCard = (context: DemoContext) => {
  let waiting = false;

  const card = demoCard(context, {
    heading: "Ask the app's own code",
    text: "The page asks the app's Kotlin and gets an answer, and the Kotlin can send the page a message later.",
    uses: ["mobile.call", "bridge.handle", "bridge.send", "onMessage"],
    actions: [
      {
        label: "Read the battery",
        primary: true,
        shell: true,
        press: async () => {
          const level = await context.mobile.call("battery", Schema.Number);

          card.show("done", `The battery is at ${level}%.`);
        },
      },
      {
        label: "Ask for a message",
        shell: true,
        press: async () => {
          waiting = true;
          card.show("waiting", "Asked. The app sends one in a second.");
          await context.mobile.call("ping", Schema.Boolean);
        },
      },
    ],
  });

  context.onMessage((name, data) => {
    if (name !== "demoMessage" || !waiting || !isSent(data)) return;

    waiting = false;
    card.show("received", `The app sent a message at ${clock(data.at)}.`);
  });

  return card.element;
};

const configCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Build settings",
    text: "What mobile.config turns on, and the app's words for channels and messages. A debug build can be inspected from chrome://inspect on a computer.",
    uses: ["mobile.config", "labels", "devTools"],
    preview: [
      h(
        "gw-expansion",
        { heading: "mobile.config", class: "demo-config" },
        h("pre", {}, JSON.stringify(context.mobile.config, null, 2)),
      ),
    ],
    actions: [],
  });

  return card.element;
};

const siteCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Needs a public website",
    text: "Website links that open the app, and signing in with a passkey, need a public site that names the app. The demo has none.",
    uses: ["assetlinks.json", "WEB_AUTHENTICATION_SUPPORT_FOR_APP"],
    actions: [],
  });

  card.show("unavailable", "Verified web links and passkeys.", {
    badge: "Not shown",
  });

  return card.element;
};

const docsCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Docs",
    text: "How the Android app and its page fit together.",
    uses: ["mobile.openExternal"],
    actions: [
      {
        label: "Read the docs",
        press: () =>
          context.mobile.openExternal(
            "https://groundwork.timmo.dev/platforms/phones/",
          ),
      },
    ],
  });

  return card.element;
};

export const phoneCards = (context: DemoContext) => [
  appCard(context),
  askCard(context),
  configCard(context),
  siteCard(context),
  docsCard(context),
];
