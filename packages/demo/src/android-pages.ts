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
import { notificationCards } from "./android-notifications.ts";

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
    path: "sample",
    name: "Sample app",
    text: "The one every platform's demo shares",
    cards: () => [h("gw-demo-app")],
  },
];
