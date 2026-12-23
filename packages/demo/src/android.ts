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

// MDI's arrow-left, bell, camera and share-variant
const icons = {
  back: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
  bell: "M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M14,21A2,2 0 0,1 12,23A2,2 0 0,1 10,21",
  camera:
    "M4,4H7L9,2H15L17,4H20A2,2 0 0,1 22,6V18A2,2 0 0,1 20,20H4A2,2 0 0,1 2,18V6A2,2 0 0,1 4,4M12,7A5,5 0 0,0 7,12A5,5 0 0,0 12,17A5,5 0 0,0 17,12A5,5 0 0,0 12,7M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9Z",
  share:
    "M18,16.08C17.24,16.08 16.56,16.38 16.04,16.85L8.91,12.7C8.96,12.47 9,12.24 9,12C9,11.76 8.96,11.53 8.91,11.3L15.96,7.19C16.5,7.69 17.21,8 18,8A3,3 0 0,0 21,5A3,3 0 0,0 18,2A3,3 0 0,0 15,5C15,5.24 15.04,5.47 15.09,5.7L8.04,9.81C7.5,9.31 6.79,9 6,9A3,3 0 0,0 3,12A3,3 0 0,0 6,15C6.79,15 7.5,14.69 8.04,14.19L15.16,18.34C15.11,18.55 15.08,18.77 15.08,19C15.08,20.61 16.39,21.91 18,21.91C19.61,21.91 20.92,20.61 20.92,19A2.92,2.92 0 0,0 18,16.08Z",
};

const shortcuts = [
  {
    id: "notifications",
    label: "Notifications",
    url: "groundwork-demo://notifications",
    icon: icons.bell,
  },
  {
    id: "camera",
    label: "Camera and files",
    url: "groundwork-demo://camera",
    icon: icons.camera,
  },
  {
    id: "inbox",
    label: "Demo inbox",
    url: "groundwork-demo://links",
    icon: icons.share,
    share: true,
  },
];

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

  #share: ShellShare | undefined;

  #link: string | undefined;

  readonly #title = h("h1", {}, appName);

  readonly #back: GwButton = h("gw-button", {
    appearance: "plain",
    variant: "neutral",
    icon: icons.back,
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

  /** Opens the page at `path`, or the list, as a step Back returns from. */
  open(path: string, search = "") {
    if (path === this.#path() && search === location.search) return;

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

      this.#link = url.href;

      if (url.origin === location.origin)
        this.open(url.pathname.slice(1), url.search);
    });

    window.addEventListener("gw-share", (event) => {
      if (event instanceof CustomEvent && isShare(event.detail))
        this.#share = event.detail;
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
      lastShare: () => this.#share,
      lastLink: () => this.#link,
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

    this.#content.replaceChildren(built?.element ?? this.#home);
    window.scrollTo(0, this.#scroll.get(path) ?? 0);

    if (changed) for (const run of built?.show ?? []) run();
  }
}

GwDemoAndroid.define("gw-demo-android");

declare global {
  interface HTMLElementTagNameMap {
    "gw-demo-android": GwDemoAndroid;
  }
}
