/**
 * What every page of the Android demo is built from: what a page is, what
 * it's handed, and the card each feature is pressed on.
 *
 * @module
 */
import type { Mobile, ShellShare } from "@timmo001/groundwork-mobile/view";
import { h, type GwButton } from "@timmo001/groundwork-ui";
import { Schema } from "effect";

/** A page of the demo. The list, the title, deep links and Back read these. */
export interface DemoPage {
  /** Its path after the app's origin, such as `notifications`. */
  readonly path: string;
  readonly name: string;
  /** Its line in the list. */
  readonly text: string;
  /** Lists it in a card of its own, after the ones without. */
  readonly group?: number;
  /** Builds its cards, once, the first time it's opened. */
  readonly cards: (context: DemoContext) => readonly HTMLElement[];
}

/** What a page's cards are handed. */
export interface DemoContext {
  readonly mobile: Mobile;
  /** The demo server's address, ending in `/`, or undefined until one is set. */
  readonly server: () => string | undefined;
  readonly setServer: (address: string | undefined) => void;
  /** Runs now, and again each time the server changes. */
  readonly onServer: (run: (address: string | undefined) => void) => void;
  /** Runs each time the page is shown, and when the app comes back to it. */
  readonly onShow: (run: () => void) => void;
  /** Runs when the page is left or hidden. */
  readonly onLeave: (run: () => void) => void;
  /** Messages from the app's own Kotlin, such as `demoAction`. */
  readonly onMessage: (run: (name: string, data: Schema.Json) => void) => void;
  /** The last share and deep link the app was opened with, this run. */
  readonly lastShare: () => ShellShare | undefined;
  readonly lastLink: () => string | undefined;
}

const outcomes = {
  done: ["Done", "success"],
  running: ["Running", "success"],
  received: ["Received", "success"],
  waiting: ["Waiting", "info"],
  canceled: ["Canceled", "neutral"],
  unavailable: ["Not on this phone", "neutral"],
  refused: ["Not allowed", "warning"],
  failed: ["Failed", "danger"],
} as const;

export type Outcome = keyof typeof outcomes;

export interface ShowOptions {
  /** The badge's text, in place of the outcome's own. */
  readonly badge?: string;
  /** Offers Android's settings for the app, or for its notifications. */
  readonly settings?: "app" | "notifications";
}

export interface DemoAction {
  readonly label: string;
  readonly press: () => void | Promise<void>;
  readonly primary?: boolean;
  /** Off outside the Android app. */
  readonly shell?: boolean;
  /** Off until the demo's server is set. */
  readonly server?: boolean;
}

export interface DemoCardOptions {
  readonly heading: string;
  readonly text: string;
  /** The API names, in the fold for people copying it. */
  readonly uses: readonly string[];
  readonly actions: readonly DemoAction[];
  /** Fields above the buttons. */
  readonly fields?: readonly HTMLElement[];
  /** What a result looks like, below the buttons. */
  readonly preview?: readonly HTMLElement[];
}

export interface DemoCard {
  readonly element: HTMLElement;
  readonly show: (
    outcome: Outcome,
    text: string,
    options?: ShowOptions,
  ) => void;
}

const needsApp = "Needs the Android app.";

const needsServer = "Set the demo's server on this page first.";

/** The time of day, as a result says when something happened. */
export const clock = (at: number) =>
  new Date(at).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });

const PermissionState = Schema.Literals(["granted", "denied", "default"]);

/** Asks for a permission from a press, and answers where it stands. */
export const askPermission = (
  context: DemoContext,
  id: "camera" | "microphone",
) => context.mobile.call("askPermission", PermissionState, { id });

/**
 * One feature: its heading, a line about it, its buttons, what happened
 * beside a badge, a way forward when it's refused and the API's name in a
 * fold. What happened shows under the buttons, so they never move.
 */
export const demoCard = (
  context: DemoContext,
  { heading, text, uses, actions, fields = [], preview = [] }: DemoCardOptions,
): DemoCard => {
  const message = h("span", { class: "demo-result-text" });
  const result = h("div", { class: "demo-result", role: "status" }, message);
  const forward = h("div", { class: "demo-forward" });

  const show: DemoCard["show"] = (outcome, words, options = {}) => {
    const [label, tone] = outcomes[outcome];

    message.textContent = words;
    result.replaceChildren(
      message,
      h("gw-chip", { size: "small", tone }, options.badge ?? label),
    );
    forward.replaceChildren();

    const { settings } = options;

    if (settings === undefined || !context.mobile.shell) return;

    const open = h(
      "gw-button",
      { appearance: "outlined", variant: "neutral" },
      "Open Android's settings",
    );

    open.addEventListener("click", () => {
      void context.mobile.call(
        "openSettings",
        Schema.Boolean,
        settings === "notifications" ? { screen: settings } : {},
      );
    });
    forward.append(open);
  };

  const run = async (action: DemoAction, button: GwButton) => {
    button.loading = true;

    try {
      await action.press();
    } catch (error) {
      show("failed", error instanceof Error ? error.message : String(error));
    } finally {
      button.loading = false;
    }
  };

  const buttons = actions.map((action) => {
    const button: GwButton = h(
      "gw-button",
      action.primary === true
        ? {}
        : { appearance: "outlined", variant: "neutral" },
      action.label,
    );

    button.addEventListener("click", () => void run(action, button));

    return button;
  });

  const shellOff = (action: DemoAction) =>
    action.shell === true && !context.mobile.shell;

  context.onServer((address) => {
    actions.forEach((action, index) => {
      const button = buttons[index];

      if (button === undefined) return;

      button.disabled =
        shellOff(action) || (action.server === true && address === undefined);
    });

    const waiting = actions.some(
      (action) => action.server === true && !shellOff(action),
    );

    if (actions.some(shellOff))
      show("unavailable", needsApp, { badge: "Needs the app" });
    else if (waiting && address === undefined)
      show("unavailable", needsServer, { badge: "Needs a server" });
    else if (message.textContent === needsServer)
      result.replaceChildren(message.cloneNode(false));
  });

  const element = h(
    "gw-card",
    { heading, description: text },
    ...fields,
    h("div", { class: "demo-buttons" }, ...buttons),
    ...preview,
    result,
    forward,
    h(
      "gw-expansion",
      { heading: "What it uses", class: "demo-uses" },
      h("ul", {}, ...uses.map((use) => h("li", {}, h("code", {}, use)))),
    ),
  );

  return { element, show };
};

/** Where `bun run serve` answers, once `adb reverse` reaches it. */
const serverDefault = "http://localhost:7371/";

/** True when the demo's server answers at `address`. */
export const reachable = async (address: string) => {
  try {
    const response = await fetch(new URL("push/vapid-key", address), {
      signal: AbortSignal.timeout(3_000),
    });

    return response.ok;
  } catch {
    return false;
  }
};

const unanswered =
  "Nothing answered there. Run bun run serve, then adb reverse tcp:7371 tcp:7371.";

/** Sets the demo's server, for a page with cards that need it. */
export const serverCard = (context: DemoContext) => {
  const field = h("gw-input", {
    label: "Server address",
    type: "url",
    value: context.server() ?? serverDefault,
  });

  const card = demoCard(context, {
    heading: "Use the demo's server",
    text: "Some cards need the server in this template. Start it with bun run serve and reach it with adb reverse tcp:7371 tcp:7371.",
    uses: ["src/serve.ts"],
    fields: [field],
    actions: [
      {
        label: "Use this server",
        press: async () => {
          const address = new URL(field.value.trim()).href.replace(/\/*$/, "/");

          if (await reachable(address)) context.setServer(address);
          else card.show("failed", unanswered);
        },
      },
      {
        label: "Forget it",
        press: () => {
          context.setServer(undefined);
          card.show("done", "Forgotten.");
        },
      },
    ],
  });

  context.onServer((address) => {
    if (address !== undefined) card.show("done", `Using ${address}`);
  });

  return card.element;
};
