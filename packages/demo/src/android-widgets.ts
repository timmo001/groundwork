/**
 * The Android demo's Widgets page: adding its two home screen widgets, what
 * each one there shows, and setting what their next load finds. It also notes
 * the item last pressed on a widget from the moment the app loads.
 *
 * @module
 */
import { DeepLink } from "@timmo001/groundwork-mobile/bridge";
import { h } from "@timmo001/groundwork-ui";
import { Schema } from "effect";

import { clock, demoCard, type DemoContext } from "./android-card.ts";

const Widget = Schema.Struct({
  id: Schema.Number,
  /** Samples, rather than One sample. */
  many: Schema.Boolean,
  all: Schema.Boolean,
  /** The ids picked, or null when it shows all or isn't set up. */
  picked: Schema.NullOr(Schema.Array(Schema.String)),
});

interface Widget extends Schema.Schema.Type<typeof Widget> {}

const Widgets = Schema.Array(Widget);

// What `SampleStates` takes, as the top of `Samples.kt` lists them
const states = [
  { value: "ready", label: "Normal" },
  { value: "offline", label: "Offline" },
  { value: "slow", label: "Past the time limit" },
  { value: "signed-out", label: "Signed out" },
  { value: "empty", label: "Nothing to show" },
  { value: "gone", label: "The picked sample is gone" },
  { value: "setup-failed", label: "Setup can't load the list" },
  { value: "one-offline", label: "One sample is offline" },
  { value: "more", label: "A sample added later" },
];

/** A sample's name from its id, as `Samples.name` makes it. */
const sampleName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

const isDeepLink = Schema.is(DeepLink);

const pressRuns: Array<() => void> = [];

let pressed: { readonly item: string; readonly at: number } | undefined;

// Until the page has scrolled up to it
let unseen = false;

const arrivedAt = (address: string) => {
  const url = new URL(address);

  if (url.pathname !== "/widgets") return;

  const item = url.searchParams.get("item");

  pressed = item === null ? undefined : { item, at: Date.now() };
  unseen = pressed !== undefined;

  for (const run of pressRuns) run();
};

// With the app closed there's no event, only the address it starts at
if (history.state === null) arrivedAt(location.href);

window.addEventListener("gw-deep-link", (event) => {
  if (event instanceof CustomEvent && isDeepLink(event.detail))
    arrivedAt(event.detail.url);
});

const pressedNotice = (context: DemoContext) => {
  const notice = h("div");

  const render = () => {
    notice.hidden = pressed === undefined;
    notice.replaceChildren(
      ...(pressed === undefined
        ? []
        : [
            h(
              "gw-alert",
              { heading: `You pressed ${sampleName(pressed.item)}` },
              `On a widget, at ${clock(pressed.at)}.`,
            ),
          ]),
    );

    if (unseen && notice.isConnected) {
      unseen = false;
      window.scrollTo(0, 0);
    }
  };

  pressRuns.push(render);
  context.onShow(render);
  context.onLeave(() => {
    pressed = undefined;
    render();
  });
  render();

  return notice;
};

const addCard = (context: DemoContext) => {
  const add = async (widget: "one" | "samples") => {
    if (await context.mobile.call("pinWidget", Schema.Boolean, { widget }))
      card.show(
        "waiting",
        "Android asks where to put it. Once added it says Not set up yet: press it on the home screen, or Set up below.",
        { badge: "Asked" },
      );
    else
      card.show(
        "unavailable",
        "This home screen can't add it from here. Hold an empty spot on it, choose Widgets and find Groundwork demo.",
        { badge: "Add it by hand" },
      );
  };

  const card = demoCard(context, {
    heading: "Add a widget",
    text: "Puts one of the demo's two widgets on the home screen.",
    uses: ["requestPinAppWidget"],
    actions: [
      {
        label: "Add One sample",
        primary: true,
        shell: true,
        press: () => add("one"),
      },
      { label: "Add Samples", shell: true, press: () => add("samples") },
    ],
  });

  return card.element;
};

const listCard = (context: DemoContext) => {
  const list = h("ul", { class: "demo-widgets" });

  const card = demoCard(context, {
    heading: "What each widget shows",
    text: "The demo's widgets on the home screen now.",
    uses: ["getAppWidgetIds", "WidgetStore", "WidgetSetup"],
    preview: [list],
    actions: [],
  });

  const row = ({ id, many, all, picked }: Widget) => {
    const name = many ? "Samples" : "One sample";
    const press = all || picked !== null ? "Change" : "Set up";

    const shows = all
      ? "Shows all of them"
      : picked === null
        ? "Not set up yet"
        : many
          ? `Shows ${picked.length} picked`
          : `Shows ${picked.map(sampleName).join(", ")}`;

    const button = h(
      "gw-button",
      {
        appearance: "outlined",
        variant: "neutral",
        label: `${press} ${name}`,
      },
      press,
    );

    button.addEventListener("click", async () => {
      try {
        await context.mobile.call("setUpWidget", Schema.Boolean, { id });
      } catch (error) {
        // It may have just been taken off the home screen
        await read();
        card.show(
          "failed",
          error instanceof Error ? error.message : String(error),
        );
      }
    });

    return h(
      "li",
      {},
      h("span", {}, h("strong", {}, name), h("span", {}, shows)),
      button,
    );
  };

  const read = async () => {
    if (!context.mobile.shell) return;

    const widgets = await context.mobile.call("widgets", Widgets);
    const count = widgets.length;

    list.replaceChildren(...widgets.map(row));

    if (count === 0)
      card.show("done", "No widgets on the home screen yet.", {
        badge: "None",
      });
    else
      card.show("done", `Read at ${clock(Date.now())}.`, {
        badge: count === 1 ? "1 widget" : `${count} widgets`,
      });
  };

  context.onShow(() => void read());
  // Android's sheet for adding one only pauses the app, so the page stays shown,
  // and one taken off the home screen can go after the page is back
  context.onMessage((name) => {
    if (
      (name === "demoResumed" || name === "demoWidgetRemoved") &&
      list.isConnected
    )
      void read();
  });

  // After the card's own first result
  queueMicrotask(() => {
    if (!context.mobile.shell)
      card.show("unavailable", "Needs the Android app.", {
        badge: "Needs the app",
      });
  });

  return card.element;
};

const stateCard = (context: DemoContext) => {
  const field = h("gw-select", {
    label: "The next load finds",
    search: "never",
  });

  field.options = states;
  field.value = "ready";

  const report = (state: string, after = "") => {
    const label = states.find(({ value }) => value === state)?.label ?? state;

    field.value = state;
    card.show(
      "done",
      `${state === "ready" ? "Widgets load as usual." : `Set to ${label}.`}${after}`,
      { badge: state === "ready" ? "Normal" : "Set" },
    );
  };

  const set = async (state: string) =>
    report(
      await context.mobile.call("widgetState", Schema.String, { state }),
      " Refreshing now.",
    );

  const card = demoCard(context, {
    heading: "Show every state",
    text: "Pick what a load finds, as a real app's widgets might, then look at the home screen. A widget that isn't set up doesn't load.",
    uses: ["WidgetLoad", "WidgetItems", "ShellWidgetProvider.refresh"],
    fields: [field],
    actions: [
      {
        label: "Set and refresh",
        primary: true,
        shell: true,
        press: () => set(field.value),
      },
      { label: "Back to normal", shell: true, press: () => set("ready") },
    ],
  });

  context.onShow(() => {
    if (!context.mobile.shell) return;

    void context.mobile
      .call("widgetState", Schema.String)
      .then((state) => report(state));
  });

  return card.element;
};

const colorsCard = (context: DemoContext) =>
  demoCard(context, {
    heading: "Widgets follow the app's theme",
    text: "Pick a theme, light or dark at the top of the app and the widgets redraw in it. Look and feel adds the phone's own colors.",
    uses: ["ShellTheme", "WidgetPalette"],
    actions: [
      { label: "Open Look and feel", press: () => context.open("look") },
    ],
  }).element;

export const widgetCards = (context: DemoContext) => [
  pressedNotice(context),
  addCard(context),
  listCard(context),
  stateCard(context),
  colorsCard(context),
];
