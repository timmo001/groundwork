/**
 * The Android demo's Permissions page: where each permission stands, asking
 * for it, and the way to Android's settings. It reads them again each time the
 * app comes back.
 *
 * @module
 */
import { Schema } from "effect";

import { demoCard, type DemoCard, type DemoContext } from "./android-card.ts";

const State = Schema.Literals(["granted", "denied", "default", "unavailable"]);

type State = Schema.Schema.Type<typeof State>;

const Permissions = Schema.Struct({
  notifications: State,
  camera: State,
  microphone: State,
  localNetwork: State,
});

const permissions = [
  {
    id: "notifications",
    heading: "Notifications",
    text: "For everything on the Notifications page.",
    uses: ["POST_NOTIFICATIONS", "mobile.requestNotifications"],
  },
  {
    id: "camera",
    heading: "Camera",
    text: "For photos, the live camera and scanning QR codes.",
    uses: ["CAMERA"],
  },
  {
    id: "microphone",
    heading: "Microphone",
    text: "For the page's live microphone. Speaking to type needs none.",
    uses: ["RECORD_AUDIO", "MODIFY_AUDIO_SETTINGS"],
  },
  {
    id: "localNetwork",
    heading: "Local network",
    text: "For finding and reaching devices, asked from Android 17.",
    uses: ["ACCESS_LOCAL_NETWORK", "mobile.localNetwork"],
  },
] as const;

const report = (card: DemoCard, state: State) => {
  if (state === "granted") card.show("done", "Allowed.", { badge: "Allowed" });
  else if (state === "denied")
    card.show("refused", "Refused. Android's settings turn it back on.");
  else if (state === "default")
    card.show("waiting", "Not asked yet.", { badge: "Not asked" });
  else
    card.show("unavailable", "This Android version doesn't ask for it.", {
      badge: "Not asked here",
    });
};

export const permissionCards = (context: DemoContext) => {
  const cards = permissions.map(({ id, heading, text, uses }) => {
    const card: DemoCard = demoCard(context, {
      heading,
      text,
      uses,
      actions: [
        {
          label: "Ask",
          shell: true,
          press: async () =>
            report(
              card,
              await context.mobile.call("askPermission", State, { id }),
            ),
        },
        {
          label: "Open Android's settings",
          shell: true,
          press: async () => {
            await context.mobile.call(
              "openSettings",
              Schema.Boolean,
              id === "notifications" ? { screen: id } : {},
            );
          },
        },
      ],
    });

    return { id, card };
  });

  context.onShow(() => {
    if (!context.mobile.shell) return;

    void context.mobile.call("permissions", Permissions).then((states) => {
      for (const { id, card } of cards) report(card, states[id]);
    });
  });

  return cards.map(({ card }) => card.element);
};
