/**
 * The Android demo's Network page: finding devices on the network, pairing
 * with a server and showing a page from it. Pairing and the page need the
 * demo's server.
 *
 * @module
 */
import {
  DiscoveredService,
  type DiscoveryMode,
} from "@timmo001/groundwork-mobile/bridge";
import {
  pair,
  PairingCode,
  parsePairingInput,
} from "@timmo001/groundwork-pwa/pairing";
import { h } from "@timmo001/groundwork-ui";
import { Schema } from "effect";

import {
  askPermission,
  demoCard,
  reachable,
  serverCard,
  type DemoContext,
} from "./android-card.ts";

const serviceType = "_groundwork-demo._tcp";

const Offered = Schema.NullOr(
  Schema.Struct({ name: Schema.String, type: Schema.String }),
);

const Permissions = Schema.Struct({ localNetwork: Schema.String });

const accessCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Local network access",
    text: "Android 17 asks before an app reaches other devices on your network.",
    uses: ["mobile.localNetwork", "ACCESS_LOCAL_NETWORK"],
    actions: [
      {
        label: "Ask for access",
        shell: true,
        press: async () => {
          const access = await context.mobile.localNetwork();

          if (access === "undeclared")
            card.show("failed", "The app's manifest doesn't declare it.");
          else if (access === "denied")
            card.show(
              "refused",
              "Off. Android's picker, under Find devices, still finds one.",
              { settings: "app" },
            );
          else {
            const { localNetwork } = await context.mobile.call(
              "permissions",
              Permissions,
            );

            card.show(
              "done",
              localNetwork === "unavailable"
                ? "This Android version doesn't ask."
                : "The app can reach your network.",
              { badge: "Allowed" },
            );
          }
        },
      },
    ],
  });

  return card.element;
};

const findCard = (context: DemoContext) => {
  const field = h("gw-input", { label: "Service type", value: serviceType });
  const found = h("gw-facts");
  const preview = h("div", { class: "demo-preview" }, found);

  found.hidden = true;

  const find = async (mode: DiscoveryMode) => {
    const type = field.value.trim();

    found.hidden = true;
    card.show(
      "waiting",
      mode === "picker" ? "Pick one in Android's list." : "Looking.",
    );

    const services = await context.mobile.discoverServices({ type, mode });

    if (services.length === 0) {
      if (mode === "picker") card.show("canceled", "Nothing was picked.");
      else
        card.show(
          "done",
          `Nothing here offers ${type}. Offer one to find, then look again.`,
          { badge: "None found" },
        );

      return;
    }

    found.items = services.map((service: DiscoveredService) => ({
      label: service.name,
      value: `${service.host ?? service.hostname ?? "No address"}, port ${service.port}`,
    }));
    found.hidden = false;
    card.show("done", `${services.length} found.`);
  };

  const card = demoCard(context, {
    heading: "Find devices",
    text: "Looks for a kind of service on the network. Android's picker needs no permission and gives the app the one you choose.",
    uses: ["mobile.discoverServices", "NsdManager"],
    fields: [field],
    preview: [preview],
    actions: [
      {
        label: "Find devices",
        primary: true,
        shell: true,
        press: async () => {
          if ((await context.mobile.localNetwork()) === "denied") {
            found.hidden = true;
            card.show(
              "refused",
              "Local network access is off. Android's picker finds a device without it.",
              { settings: "app" },
            );

            return;
          }

          await find("browse");
        },
      },
      {
        label: "Use Android's picker",
        shell: true,
        press: () => find("picker"),
      },
      {
        label: "Offer one to find",
        shell: true,
        press: async () => {
          if ((await context.mobile.localNetwork()) === "denied") {
            card.show("refused", "Local network access is off.", {
              settings: "app",
            });

            return;
          }

          const offered = await context.mobile.call("offerService", Offered);

          if (offered !== null)
            card.show("running", `This phone offers ${offered.name}.`, {
              badge: "Offering",
            });
        },
      },
      {
        label: "Stop offering",
        shell: true,
        press: async () => {
          await context.mobile.call("offerService", Offered, { on: false });
          card.show("done", "This phone offers nothing now.");
        },
      },
    ],
  });

  return card.element;
};

const pairCard = (context: DemoContext) => {
  const field = h("gw-input", { label: "Pairing code or link" });
  const pairing = h("gw-pairing");

  pairing.hidden = true;

  const make = async () => {
    const response = await fetch(new URL("pairing-code", context.server()));

    return Schema.decodeUnknownSync(PairingCode)(await response.json());
  };

  const card = demoCard(context, {
    heading: "Pair with a server",
    text: "The server shows a one-time code. Scan it, or type it or its link here.",
    uses: ["mobile.scanQr", "gw-pairing", "parsePairingInput", "pair"],
    fields: [field],
    preview: [pairing],
    actions: [
      {
        label: "Pair",
        primary: true,
        server: true,
        press: async () => {
          const link = parsePairingInput(field.value, context.server() ?? "");

          if (link === undefined) {
            card.show("failed", "That isn't a code or a pairing link.");

            return;
          }

          if (!(await reachable(link.service))) {
            card.show("failed", "The server didn't answer. Start it first.", {
              badge: "Server down",
            });

            return;
          }

          const paired = await pair(link, {
            id: crypto.randomUUID(),
            name: "Groundwork demo",
            platform: "android",
          });

          if (paired === undefined) {
            card.show(
              "failed",
              "The server refused it. A code works once, for five minutes.",
            );

            return;
          }

          if (!pairing.hidden) pairing.device = "This phone";

          card.show("done", `Paired with ${paired.service.name}.`, {
            badge: "Paired",
          });
        },
      },
      {
        label: "Show a code",
        server: true,
        press: async () => {
          const address = context.server();

          if (address === undefined || !(await reachable(address))) {
            pairing.hidden = true;
            card.show("failed", "The server didn't answer. Start it first.", {
              badge: "Server down",
            });

            return;
          }

          pairing.device = "";
          pairing.make = make;
          pairing.hidden = false;
          card.show("done", "Scan it with another phone, or type it above.");
        },
      },
      {
        label: "Scan a code",
        shell: true,
        press: async () => {
          if ((await askPermission(context, "camera")) !== "granted") {
            card.show("refused", "The camera is off for this app.", {
              settings: "app",
            });

            return;
          }

          const text = await context.mobile.scanQr({
            hint: "Scan the server's pairing code",
          });

          if (text === undefined) card.show("canceled", "Nothing was scanned.");
          else {
            field.value = text;
            card.show("done", "Scanned. Press Pair.");
          }
        },
      },
    ],
  });

  return card.element;
};

const hostedCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "A page from a server",
    text: "A page at an address the app allows opens inside it and can call it. Its link brings you back, and so does Back.",
    uses: [
      "origins in mobile.config",
      "url in mobile.config",
      "refreshOrigins",
      "GROUNDWORK_DEV_URL",
    ],
    actions: [
      {
        label: "Open the server's page",
        primary: true,
        shell: true,
        server: true,
        press: async () => {
          const address = context.server();

          if (address === undefined) return;

          if (
            !context.mobile.config.origins.includes(new URL(address).origin)
          ) {
            card.show(
              "unavailable",
              "The app doesn't allow that address. Add it to origins in mobile.config, or call refreshOrigins after pairing.",
              { badge: "Not allowed yet" },
            );

            return;
          }

          if (!(await reachable(address))) {
            card.show(
              "failed",
              "The server didn't answer, so the app stayed here. Start it and try again.",
              { badge: "Server down" },
            );

            return;
          }

          location.href = new URL("hosted", address).href;
        },
      },
    ],
  });

  return card.element;
};

export const networkCards = (context: DemoContext) => [
  accessCard(context),
  findCard(context),
  serverCard(context),
  pairCard(context),
  hostedCard(context),
];
