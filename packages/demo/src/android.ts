/**
 * `gw-demo-android`: the Android demo, a list of what the shell does and a
 * page for each, at a path of its own so links, shortcuts, the tile and
 * notifications open it and Back steps through them. On a narrow window the
 * list is the first page; on a wide one it stays beside the pages. Put the
 * app bar's actions inside with `slot="actions"`, hand it the connection
 * with `connect`, and load `android.css` and `web.css` with it.
 *
 * @module
 */
import {
  DeepLink,
  ShellShare,
  type Notice,
} from "@timmo001/groundwork-mobile/bridge";
// Before the listeners below, so what opened the app is noted first
import { shortcuts } from "./android-links.ts";
import type { Mobile } from "@timmo001/groundwork-mobile/view";
import {
  GwElement,
  h,
  on,
  withViewTransition,
  type GwButton,
  type GwSideLayout,
} from "@timmo001/groundwork-ui";
import { Schema } from "effect";

import type { DemoContext, DemoPage } from "./android-card.ts";
import { demoPages } from "./android-pages.ts";

export type { DemoCard, DemoContext, DemoPage } from "./android-card.ts";

const appName = "Groundwork demo";

// Below this the list is its own page
const listBelow = "48rem";

const serverKey = "gw-demo-server";

// MDI's arrow-left
const backIcon =
  "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z";

interface Built {
  readonly element: HTMLElement;
  readonly show: Array<() => void>;
  readonly leave: Array<() => void>;
}

const isDeepLink = Schema.is(DeepLink);

const isShare = Schema.is(ShellShare);

// What a history entry made here holds: how many steps Back has behind it
const isStep = Schema.is(Schema.Struct({ depth: Schema.Number }));

/** The pages listed, in a card for each group. */
const listOf = (pick: (path: string) => void) => {
  const groups = [...new Set(demoPages.map((page) => page.group ?? 0))].sort(
    (first, second) => first - second,
  );

  return h(
    "div",
    { class: "demo-list" },
    ...groups.map((group) => {
      const list = h("gw-nav-list", { label: "Pages", wrap: true });

      list.items = demoPages
        .filter((page) => (page.group ?? 0) === group)
        .map((page) => ({
          label: page.name,
          detail: page.text,
          href: `/${page.path}`,
        }));
      on(list, "pick", (event) => {
        event.preventDefault();
        pick(event.detail.href?.slice(1) ?? "");
      });

      return h("gw-card", { flush: true }, list);
    }),
  );
};

export class GwDemoAndroid extends GwElement {
  static override shadow = false;

  #mobile: Mobile | undefined;

  readonly #narrow = window.matchMedia(`(width < ${listBelow})`);

  readonly #built = new Map<string, Built>();

  readonly #scroll = new Map<string, number>();

  readonly #serverRuns: Array<(address: string | undefined) => void> = [];

  readonly #messageRuns: Array<(name: string, data: Schema.Json) => void> = [];

  #shown: string | undefined;

  readonly #title = h("h1", {}, appName);

  readonly #back: GwButton = h("gw-button", {
    appearance: "plain",
    variant: "neutral",
    icon: backIcon,
    label: "Back",
    hidden: true,
  });

  readonly #banner = h("gw-banner", { tone: "info" });

  readonly #notices = h("div", { class: "demo-notices", role: "status" });

  readonly #content = h("div", { class: "demo-content" });

  readonly #side = listOf((path) => this.open(path));

  readonly #home = listOf((path) => this.open(path));

  /** Hands it the connection, which shows the page at the address. */
  connect(mobile: Mobile) {
    this.#mobile = mobile;

    if (!mobile.shell) {
      this.#banner.textContent =
        "This is a browser, so what needs the Android app is off. The rest works.";
      this.#banner.open = true;
    } else void mobile.setShortcuts(shortcuts);

    this.#render();
  }

  /** A notice that couldn't be a notification, for `onNotice`. */
  notice({ heading, body = "", tone = "info" }: Notice) {
    const dismiss = h(
      "gw-button",
      { slot: "actions", appearance: "plain", size: "small" },
      "Dismiss",
    );

    dismiss.addEventListener("click", () => this.#notices.replaceChildren());
    this.#notices.replaceChildren(
      h("gw-alert", { tone, heading }, body, dismiss),
    );
  }

  /** A message from the app's own Kotlin, for `onMessage`. */
  message(name: string, data: Schema.Json) {
    for (const run of this.#messageRuns) run(name, data);
  }

  /**
   * Opens the page at `path`, or the list, as a step Back returns from. The
   * page already open takes the new search without another step.
   */
  open(path: string, search = "") {
    if (path === this.#path()) {
      history.replaceState(history.state, "", `/${path}${search}`);

      return;
    }

    this.#scroll.set(this.#path(), window.scrollY);
    history.pushState({ depth: this.#depth() + 1 }, "", `/${path}${search}`);
    void this.#travel("gw-forward");
  }

  protected override create(root: HTMLElement) {
    const actions = [...root.querySelectorAll(":scope > [slot='actions']")];

    history.scrollRestoration = "manual";

    // A page opened directly has the list behind it, so Back goes there
    if (history.state === null && this.#page(this.#path()) !== undefined) {
      const address = location.href;

      history.replaceState({ depth: 0 }, "", "/");
      history.pushState({ depth: 1 }, "", address);
    }

    this.#back.addEventListener("click", () => {
      if (this.#depth() > 0) history.back();
      else {
        history.replaceState({ depth: 0 }, "", "/");
        void this.#travel("gw-back");
      }
    });

    const layout: GwSideLayout = h(
      "gw-side-layout",
      { "side-below": listBelow, "no-browse": true, label: "Pages" },
      h("div", { slot: "side" }, this.#side),
      h("main", {}, this.#notices, this.#content),
    );

    root.replaceChildren(
      h(
        "gw-app-bar",
        {},
        h(
          "span",
          { slot: "brand", class: "demo-bar" },
          this.#back,
          this.#title,
        ),
        ...actions,
      ),
      this.#banner,
      layout,
    );

    window.addEventListener("popstate", () => void this.#travel("gw-back"));

    // Android's Back. The app steps back itself, since the WebView skips
    // history a page made without a press, such as a page opened directly
    let asking = false;

    window.addEventListener("gw-close-request", (event) => {
      if (asking || event.defaultPrevented || this.#depth() === 0) return;

      // Full screen ends before a step back, and the shell ends it
      if (document.fullscreenElement !== null) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      asking = true;

      // An open overlay takes it first, whenever it started listening
      const free = window.dispatchEvent(
        new Event("gw-close-request", { cancelable: true }),
      );

      asking = false;

      if (free) history.back();
    });

    window.addEventListener("gw-deep-link", (event) => {
      if (!(event instanceof CustomEvent) || !isDeepLink(event.detail)) return;

      const url = new URL(event.detail.url);

      if (url.origin === location.origin)
        this.open(url.pathname.slice(1), url.search);
    });

    // A share has no address, and Links and sharing is where it shows
    window.addEventListener("gw-share", (event) => {
      if (event instanceof CustomEvent && isShare(event.detail))
        this.open("links");
    });

    this.#narrow.addEventListener("change", () => this.#render());

    document.addEventListener("visibilitychange", () => {
      const shown = this.#built.get(this.#shown ?? "");

      for (const run of (document.hidden ? shown?.leave : shown?.show) ?? [])
        run();
    });
  }

  #path() {
    const path = location.pathname.replace(/^\/+|\/+$/g, "");

    // Where the shell starts the app
    return path === "index.html" ? "" : path;
  }

  #depth() {
    return isStep(history.state) ? history.state.depth : 0;
  }

  #page(path: string) {
    return demoPages.find((page) => page.path === path);
  }

  #travel(type: "gw-forward" | "gw-back") {
    return withViewTransition(() => this.#render(), { types: [type] });
  }

  #build(page: DemoPage, mobile: Mobile): Built {
    const built = this.#built.get(page.path);

    if (built !== undefined) return built;

    const show: Array<() => void> = [];
    const leave: Array<() => void> = [];

    const context: DemoContext = {
      mobile,
      server: () => localStorage.getItem(serverKey) ?? undefined,
      setServer: (address) => {
        if (address === undefined) localStorage.removeItem(serverKey);
        else localStorage.setItem(serverKey, address);

        for (const run of this.#serverRuns) run(address);
      },
      onServer: (run) => {
        this.#serverRuns.push(run);
        // After the card that asked is made
        queueMicrotask(() => run(localStorage.getItem(serverKey) ?? undefined));
      },
      onShow: (run) => show.push(run),
      onLeave: (run) => leave.push(run),
      onMessage: (run) => this.#messageRuns.push(run),
      open: (path) => this.open(path),
    };

    const made = {
      element: h(
        "section",
        { class: "demo-page", "aria-label": page.name },
        ...page.cards(context),
      ),
      show,
      leave,
    };

    this.#built.set(page.path, made);

    return made;
  }

  #render() {
    const mobile = this.#mobile;

    if (mobile === undefined) return;

    const narrow = this.#narrow.matches;
    const path = this.#path();
    // Beside the list there's always a page to show
    const page = this.#page(path) ?? (narrow ? undefined : demoPages[0]);
    const built = page && this.#build(page, mobile);
    const changed = page?.path !== this.#shown;

    if (changed)
      for (const run of this.#built.get(this.#shown ?? "")?.leave ?? []) run();

    this.#shown = page?.path;
    this.#title.textContent = page?.name ?? appName;
    this.#back.hidden = !narrow || page === undefined;

    for (const list of this.#side.querySelectorAll("gw-nav-list"))
      list.current = page === undefined ? "" : `/${page.path}`;

    const element = built?.element ?? this.#home;

    // Left alone when only the layout changed: moving it would end full screen
    // and lose the scroll position
    if (this.#content.firstChild !== element) {
      this.#content.replaceChildren(element);
      window.scrollTo(0, this.#scroll.get(path) ?? 0);
    }

    if (changed) for (const run of built?.show ?? []) run();
  }
}

GwDemoAndroid.define("gw-demo-android");

declare global {
  interface HTMLElementTagNameMap {
    "gw-demo-android": GwDemoAndroid;
  }
}
