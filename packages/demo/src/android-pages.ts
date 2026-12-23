/**
 * The Android demo's pages, in the order the list shows them. The list, the
 * title, deep links and Back all read this, so a new page is a new entry.
 *
 * @module
 */
import { h } from "@timmo001/groundwork-ui";

import "./web.ts";
import { cameraCards } from "./android-camera.ts";
import type { DemoPage } from "./android-card.ts";
import { linksCards } from "./android-links.ts";
import { lookCards } from "./android-look.ts";
import { networkCards } from "./android-network.ts";
import { notificationCards } from "./android-notifications.ts";
import { permissionCards } from "./android-permissions.ts";
import { phoneCards } from "./android-phone.ts";
import { widgetCards } from "./android-widgets.ts";

export const demoPages: readonly DemoPage[] = [
  {
    path: "notifications",
    name: "Notifications",
    text: "Actions, replies, Live Updates, push",
    cards: notificationCards,
  },
  {
    path: "camera",
    name: "Camera, voice and files",
    text: "Photos, QR codes, speech, picking and saving",
    cards: cameraCards,
  },
  {
    path: "links",
    name: "Links and sharing",
    text: "Deep links, shares, shortcuts, tile",
    cards: linksCards,
  },
  {
    path: "widgets",
    name: "Widgets",
    text: "Adding, setup, every state",
    cards: widgetCards,
  },
  {
    path: "look",
    name: "Look and feel",
    text: "Phone colors, bars, Back, keyboard",
    cards: lookCards,
  },
  {
    path: "network",
    name: "Network",
    text: "Finding devices, pairing, a hosted page",
    cards: networkCards,
  },
  {
    path: "sample",
    name: "Sample app",
    text: "The one every platform's demo shares",
    cards: () => [h("gw-demo-app")],
  },
  {
    path: "permissions",
    name: "Permissions",
    text: "Where each one stands",
    group: 1,
    cards: permissionCards,
  },
  {
    path: "phone",
    name: "This phone",
    text: "Versions, the app's own requests, settings",
    group: 1,
    cards: phoneCards,
  },
];
