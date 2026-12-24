/**
 * The Android demo's Links and sharing page: the ways into the app and out of
 * it. It also holds the app's shortcuts, and notes what opened the app last
 * from the moment the app loads.
 *
 * @module
 */
import { DeepLink, ShellShare } from "@timmo001/groundwork-mobile/bridge";
import type { SharedFile } from "@timmo001/groundwork-mobile/bridge";
import { h } from "@timmo001/groundwork-ui";
import { Option, Schema } from "effect";

import { clock, demoCard, type DemoContext } from "./android-card.ts";

// MDI's bell, camera, share-variant and cellphone
const icons = {
  bell: "M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M14,21A2,2 0 0,1 12,23A2,2 0 0,1 10,21",
  camera:
    "M4,4H7L9,2H15L17,4H20A2,2 0 0,1 22,6V18A2,2 0 0,1 20,20H4A2,2 0 0,1 2,18V6A2,2 0 0,1 4,4M12,7A5,5 0 0,0 7,12A5,5 0 0,0 12,17A5,5 0 0,0 17,12A5,5 0 0,0 12,7M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9Z",
  share:
    "M18,16.08C17.24,16.08 16.56,16.38 16.04,16.85L8.91,12.7C8.96,12.47 9,12.24 9,12C9,11.76 8.96,11.53 8.91,11.3L15.96,7.19C16.5,7.69 17.21,8 18,8A3,3 0 0,0 21,5A3,3 0 0,0 18,2A3,3 0 0,0 15,5C15,5.24 15.04,5.47 15.09,5.7L8.04,9.81C7.5,9.31 6.79,9 6,9A3,3 0 0,0 3,12A3,3 0 0,0 6,15C6.79,15 7.5,14.69 8.04,14.19L15.16,18.34C15.11,18.55 15.08,18.77 15.08,19C15.08,20.61 16.39,21.91 18,21.91C19.61,21.91 20.92,20.61 20.92,19A2.92,2.92 0 0,0 18,16.08Z",
  phone:
    "M17,19H7V5H17M17,1H7C5.89,1 5,1.89 5,3V21A2,2 0 0,0 7,23H17A2,2 0 0,0 19,21V3C19,1.89 18.1,1 17,1Z",
};

/** The long-press shortcuts, the last one in the share sheet as well. */
export const shortcuts = [
  {
    id: "notifications",
    label: "Notifications",
    url: "groundwork-demo://notifications?from=shortcut",
    icon: icons.bell,
  },
  {
    id: "camera",
    label: "Camera and files",
    url: "groundwork-demo://camera?from=shortcut",
    icon: icons.camera,
  },
  {
    id: "inbox",
    label: "Demo inbox",
    url: "groundwork-demo://links?from=shortcut",
    icon: icons.share,
    share: true,
  },
];

// Pinned and turned off on its own, so the ones above stay
const pinned = {
  id: "pinned",
  label: "This phone",
  url: "groundwork-demo://phone?from=pinned",
  icon: icons.phone,
};

const Arrival = Schema.Struct({
  how: Schema.String,
  detail: Schema.String,
  at: Schema.Number,
  tile: Schema.Boolean,
});

interface Arrival extends Schema.Schema.Type<typeof Arrival> {}

const ArrivalJson = Schema.fromJsonString(Arrival);

const decodeArrival = Schema.decodeUnknownOption(ArrivalJson);

const encodeArrival = Schema.encodeSync(ArrivalJson);

const isDeepLink = Schema.is(DeepLink);

const isShare = Schema.is(ShellShare);

// Kept while the app runs, so coming back from the hosted page, which loads
// the app again, doesn't count as opening it
const arrivalKey = "gw-demo-arrival";

const arrivalRuns: Array<() => void> = [];

const lastArrival = () =>
  Option.getOrUndefined(decodeArrival(sessionStorage.getItem(arrivalKey)));

const arrived = (how: string, detail: string, tile = false) => {
  sessionStorage.setItem(
    arrivalKey,
    encodeArrival({ how, detail, tile, at: Date.now() }),
  );

  for (const run of arrivalRuns) run();
};

/** The ways a link says it was made, in its `from`. */
const sources = new Map([
  ["tile", "The quick settings tile"],
  ["shortcut", "A shortcut on the app's icon"],
  ["pinned", "The pinned shortcut"],
  ["page", "A link on this page"],
]);

const arrivedAt = (address: string) => {
  const url = new URL(address);
  const from = url.searchParams.get("from") ?? "";
  const icon = url.pathname === "/" || url.pathname === "/index.html";

  arrived(
    sources.get(from) ?? (icon ? "The app's icon" : "A link"),
    icon ? "" : `It opened ${url.pathname}.`,
    from === "tile",
  );
};

// With the app closed there's no event, only the address it starts at. A page
// brought back, after Android made the app again, already has its history
if (
  history.state === null &&
  (lastArrival() === undefined ||
    new URLSearchParams(location.search).has("from"))
)
  arrivedAt(location.href);

window.addEventListener("gw-deep-link", (event) => {
  if (event instanceof CustomEvent && isDeepLink(event.detail))
    arrivedAt(event.detail.url);
});

// The files of the last share, until the card has shown them: their addresses
// only last as long as the app does
let shared: readonly SharedFile[] | undefined;

const units = ["B", "kB", "MB", "GB"];

const fileLine = ({ name, size }: SharedFile) => {
  if (size === undefined) return name;

  const power = Math.min(
    Math.floor(Math.log10(Math.max(size, 1)) / 3),
    units.length - 1,
  );

  const amount = (size / 1000 ** power).toFixed(power === 0 ? 0 : 1);

  return `${name} (${amount} ${units[power]})`;
};

window.addEventListener("gw-share", (event) => {
  if (!(event instanceof CustomEvent) || !isShare(event.detail)) return;

  const { title, text, url, shortcutId, files = [] } = event.detail;

  shared = files;

  arrived(
    shortcutId === "inbox"
      ? "A share to Demo inbox in the share sheet"
      : "A share from another app",
    [title, text, url, ...files.map(fileLine)]
      .filter((part) => part !== undefined)
      .join("\n"),
  );
});

const arrivalCard = (context: DemoContext) => {
  const previews = h("div", { class: "demo-shared" });

  const card = demoCard(context, {
    heading: "What opened the app",
    text: "Its icon, a shortcut, the tile, a link, or text, a link or files shared from another app. The last one shows here.",
    uses: [
      "onDeepLink",
      "onShare",
      "gw-deep-link",
      "gw-share",
      "mobile.releaseShare",
    ],
    actions: [
      {
        label: "Follow a link to this page",
        shell: true,
        press: () =>
          context.mobile.openExternal("groundwork-demo://links?from=page"),
      },
    ],
    preview: [previews],
  });

  // Draws the shared pictures, then lets the shell forget every shared file
  const showShared = async () => {
    if (shared === undefined) return;

    const files = shared;

    shared = undefined;

    const pictures = files
      .filter((file) => file.type.startsWith("image/"))
      .map((file) => h("img", { src: file.url, alt: file.name }));

    previews.replaceChildren(...pictures);
    await Promise.allSettled(pictures.map((picture) => picture.decode()));
    await context.mobile.releaseShare(files.map((file) => file.id));
  };

  const render = () => {
    const last = lastArrival();

    if (last === undefined) return;

    card.show(
      "received",
      `${last.how}, at ${clock(last.at)}. ${last.detail}`.trim(),
    );
    void showShared();
  };

  arrivalRuns.push(render);
  // After the card's own first result, outside the app
  queueMicrotask(render);

  return card.element;
};

const linksOutCard = (context: DemoContext) => {
  const open = async (url: string) => {
    if (!context.mobile.shell) {
      await context.mobile.openExternal(url);
      card.show("done", "Handed to the browser.");

      return;
    }

    if (await context.mobile.call("openExternal", Schema.Boolean, { url }))
      card.show("done", "Handed to another app.");
    else card.show("unavailable", "No app on this phone opens that.");
  };

  const web = "https://groundwork.timmo.dev";
  const mail = "mailto:demo@example.com";
  const call = "tel:+15555550100";

  const card = demoCard(context, {
    heading: "Links out of the app",
    text: "A website, an email address or a phone number opens in the app that handles it. Press a button, or a plain link.",
    uses: ["mobile.openExternal", "<a href>", "externalSchemes"],
    preview: [
      h(
        "p",
        { class: "demo-links" },
        h("a", { href: web }, "Website"),
        h("a", { href: mail }, "Email"),
        h("a", { href: call }, "Phone number"),
      ),
    ],
    actions: [
      { label: "Open a website", primary: true, press: () => open(web) },
      { label: "Write an email", press: () => open(mail) },
      { label: "Dial a number", press: () => open(call) },
    ],
  });

  return card.element;
};

const shortcutsCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Shortcuts",
    text: "Hold the app's icon to see them. This one can be pinned to the home screen, turned off and turned back on.",
    uses: [
      "mobile.setShortcuts",
      "mobile.pinShortcut",
      "mobile.disableShortcuts",
    ],
    actions: [
      {
        label: "Pin one",
        primary: true,
        shell: true,
        press: async () => {
          if (await context.mobile.pinShortcut(pinned))
            card.show("done", "Android asks where to put This phone.");
          else card.show("unavailable", "This home screen can't pin them.");
        },
      },
      {
        label: "Turn it off",
        shell: true,
        press: async () => {
          await context.mobile.disableShortcuts(
            [pinned.id],
            "Turned off in the demo. Turn it back on in Links and sharing.",
          );
          card.show("done", "A pinned This phone is grayed out now.", {
            badge: "Off",
          });
        },
      },
      {
        label: "Turn it back on",
        shell: true,
        press: async () => {
          // Publishing it turns a pinned one back on; the second call takes
          // it out of the long-press menu again
          await context.mobile.setShortcuts([pinned, ...shortcuts]);
          await context.mobile.setShortcuts(shortcuts);
          card.show("done", "A pinned This phone works again.", {
            badge: "On",
          });
        },
      },
    ],
  });

  return card.element;
};

const tileCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Quick settings tile",
    text: "Pull down the quick settings, edit them and add the Groundwork demo tile. It opens this page.",
    uses: ["ShellTileService", "groundwork.tileLink"],
    actions: [],
  });

  const render = () => {
    const last = lastArrival();

    if (last?.tile === true)
      card.show("received", `The tile opened the app at ${clock(last.at)}.`);
    else if (context.mobile.shell)
      card.show("waiting", "The tile didn't open the app last.");
  };

  arrivalRuns.push(render);
  render();

  return card.element;
};

export const linksCards = (context: DemoContext) => [
  arrivalCard(context),
  linksOutCard(context),
  shortcutsCard(context),
  tileCard(context),
];
