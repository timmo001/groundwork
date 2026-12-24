/**
 * The Android demo's Look and feel page: the phone's colors, its bars, full
 * screen, Back and the keyboard, turning it, and the icon and splash screen.
 *
 * @module
 */
// An ambient declaration can't be imported, and the template's build, which
// only includes its own files, needs it too
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./webm.d.ts" />
import { AndroidThemeMessage } from "@timmo001/groundwork-mobile/bridge";
import { h, on } from "@timmo001/groundwork-ui";

import { clock, demoCard, type DemoContext } from "./android-card.ts";
import clip from "./android-clip.webm";

/**
 * Presses something in the app bar's theme picker, so the app that keeps the
 * theme applies it as it would a press there.
 */
const pick = (type: "theme" | "mode", detail: Record<string, string>) =>
  document
    .querySelector("gw-theme-picker")
    ?.dispatchEvent(new CustomEvent(type, { detail }));

const swatchRoles = [
  "primary",
  "surface",
  "surfaceContainer",
  "onSurface",
  "error",
] as const;

const colorsCard = (context: DemoContext) => {
  const swatches = h("div", { class: "demo-preview" });

  const card = demoCard(context, {
    heading: "The phone's colors",
    text: "The colors Android takes from the wallpaper, offered as a theme. Change the wallpaper and come back.",
    uses: ["onAndroidTheme", "pageTheme.setAndroidTheme"],
    preview: [swatches],
    actions: [
      {
        label: "Use the phone's colors",
        primary: true,
        shell: true,
        press: () => {
          pick("theme", { id: "android" });
          card.show("done", "Using the phone's colors.");
        },
      },
      {
        label: "Back to the app's colors",
        press: () => {
          document
            .querySelector("gw-theme-picker")
            ?.dispatchEvent(new CustomEvent("reset"));
          card.show("done", "Using the app's own theme.");
        },
      },
    ],
  });

  const read = async () => {
    if (!context.mobile.shell) return;

    const { colors } = await context.mobile.call(
      "androidTheme",
      AndroidThemeMessage,
    );

    if (colors === null) {
      swatches.replaceChildren();
      card.show("unavailable", "This phone offers no colors to apps.");

      return;
    }

    swatches.replaceChildren(
      ...[colors.light, colors.dark].map((scheme, index) =>
        h(
          "div",
          {
            class: "demo-swatches",
            role: "img",
            "aria-label": `The phone's ${index === 0 ? "light" : "dark"} colors`,
          },
          ...swatchRoles.map((role) => {
            const swatch = h("span", {});

            swatch.style.background = scheme[role] ?? "transparent";

            return swatch;
          }),
        ),
      ),
    );
  };

  context.onShow(() => void read());

  return card.element;
};

const barsCard = (context: DemoContext) => {
  const set = (mode: "light" | "dark" | "auto") => {
    pick("mode", { mode });

    // The theme applies on the next frame
    requestAnimationFrame(() => {
      const dark = getComputedStyle(
        document.documentElement,
      ).colorScheme.includes("dark");

      card.show(
        "done",
        mode === "auto"
          ? "The page and the bar icons follow the phone."
          : `The page is ${dark ? "dark, so the bar icons are light" : "light, so the bar icons are dark"}.`,
      );
    });
  };

  const card = demoCard(context, {
    heading: "Status and navigation bars",
    text: "The page draws under them and keeps clear of them. Their icons follow the page, even when the phone is set the other way.",
    uses: ["systemBars", "env(safe-area-inset-*)"],
    actions: [
      { label: "Light page", press: () => set("light") },
      { label: "Dark page", press: () => set("dark") },
      { label: "Follow the phone", press: () => set("auto") },
    ],
  });

  return card.element;
};

const fullScreenCard = (context: DemoContext) => {
  const video = h("video", {
    src: clip,
    controls: "",
    loop: "",
    playsinline: "",
    "aria-label": "A test pattern with a running counter",
  });

  const menu = h("gw-menu-button", {
    label: "Open a menu",
    appearance: "outlined",
  });

  menu.items = ["One", "Two", "Three"].map((label) => ({
    value: label,
    label,
  }));

  const leave = h("gw-button", {}, "Leave full screen");

  const panel = h(
    "div",
    { class: "demo-full-screen" },
    h("p", {}, "Any element can fill the screen."),
    h("gw-input", { label: "Type something" }),
    menu,
    leave,
  );

  const card = demoCard(context, {
    heading: "Full screen",
    text: "Use the video's full screen button, or fill the screen with a panel. Back closes an open menu first, then leaves full screen.",
    uses: ["requestFullscreen()", "<video controls>", "gw-close-request"],
    preview: [h("div", { class: "demo-preview" }, video), panel],
    actions: [
      {
        label: "Fill the screen",
        press: async () => {
          try {
            await panel.requestFullscreen();
          } catch {
            card.show("unavailable", "This page can't fill the screen.");
          }
        },
      },
    ],
  });

  leave.addEventListener("click", () => void document.exitFullscreen());

  for (const element of [video, panel])
    element.addEventListener("fullscreenchange", () =>
      card.show(
        "done",
        document.fullscreenElement ? "Full screen." : "Left full screen.",
      ),
    );

  context.onLeave(() => video.pause());

  return card.element;
};

const backCard = (context: DemoContext) => {
  let opened: "sheet" | "dialog" | "menu" | undefined;

  const sheet = h(
    "gw-sheet",
    { heading: "A sheet" },
    h(
      "p",
      {},
      "Tap the field below. Back closes the keyboard first, then the sheet.",
    ),
    h("gw-input", { slot: "footer", label: "Type something" }),
  );

  const dialog = h(
    "gw-dialog",
    { heading: "A dialog" },
    h("p", {}, "Press Back to close it."),
    h("gw-button", { slot: "actions", value: "ok" }, "Close"),
  );

  const menu = h("gw-menu-button", {
    label: "Open a menu",
    appearance: "outlined",
  });

  menu.items = ["One", "Two", "Three"].map((label) => ({
    value: label,
    label,
  }));

  const card = demoCard(context, {
    heading: "Back closes what's on top",
    text: "Open one and press Back: it closes, and you stay on this page. The next Back leaves the page.",
    uses: ["gw-close-request", "gw-sheet", "gw-dialog", "gw-menu-button"],
    preview: [h("div", { class: "demo-menu" }, menu), sheet, dialog],
    actions: [
      {
        label: "Open a sheet",
        primary: true,
        press: () => {
          opened = "sheet";
          sheet.show();
        },
      },
      {
        label: "Open a dialog",
        press: () => {
          opened = "dialog";
          dialog.show();
        },
      },
    ],
  });

  menu.addEventListener("click", () => {
    opened = "menu";
  });
  on(menu, "select", (event) => {
    opened = undefined;
    card.show("done", `Picked ${event.detail.value}.`);
  });

  window.addEventListener("gw-close-request", (event) => {
    // Read once everything listening has had its turn
    queueMicrotask(() => {
      if (!event.defaultPrevented || opened === undefined) return;

      card.show("done", `Back closed the ${opened}.`);
      opened = undefined;
    });
  });

  // Closed some other way, so a later Back isn't counted for it
  for (const overlay of [sheet, dialog])
    overlay.addEventListener("close", () =>
      setTimeout(() => {
        if (opened === undefined) return;

        card.show("done", `The ${opened} closed.`);
        opened = undefined;
      }),
    );

  return card.element;
};

const sizeCard = (context: DemoContext) => {
  const loaded = Date.now();

  const card = demoCard(context, {
    heading: "Turning and resizing",
    text: "Turn the phone or resize the window. The page lays itself out again without loading again.",
    uses: ["android:configChanges", "gw-side-layout"],
    actions: [],
  });

  const render = () =>
    card.show(
      "done",
      `${window.innerWidth} by ${window.innerHeight}. Open since ${clock(loaded)}.`,
      { badge: window.innerWidth > window.innerHeight ? "Wide" : "Tall" },
    );

  window.addEventListener("resize", render);
  render();

  return card.element;
};

const iconCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Icon and splash screen",
    text: "Close the app and open it again to see the splash screen, light or dark with the phone. Turn on themed icons for a one-color app icon.",
    uses: [
      "gw_splash_background",
      "<monochrome> in ic_launcher.xml",
      "gw_notification_icon",
    ],
    actions: [
      {
        label: "See the notification icon",
        shell: true,
        press: async () => {
          if ((await context.mobile.requestNotifications()) !== "granted") {
            card.show("refused", "Notifications are off for this app.", {
              settings: "notifications",
            });

            return;
          }

          await context.mobile.notify({
            heading: "The notification icon",
            body: "It's in the status bar too.",
            tag: "icon",
          });
          card.show("done", "Sent. Look at the status bar.");
        },
      },
    ],
  });

  return card.element;
};

export const lookCards = (context: DemoContext) => [
  colorsCard(context),
  barsCard(context),
  fullScreenCard(context),
  backCard(context),
  sizeCard(context),
  iconCard(context),
];
