/**
 * A tear browser test for tap-highlight inheritance and `:active` press states
 * in Chromium: slotted links and buttons inside linked `gw-card`s,
 * `gw-choice-group` detail slots and pressable `gw-table` rows keep `html`'s
 * tap highlight, `gw-choice-group`'s picture button keeps it too, the
 * components' own controls follow `--gw-tap-highlight-color`, and every
 * control that suppresses the highlight shows a real `:active` press look.
 * `mise run test:browser tap-highlight` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

const htmlHighlight = "rgb(255, 0, 128)";
const overrideHighlight = "rgb(0, 128, 255)";
const transparentHighlight = "rgba(0, 0, 0, 0)";
const neutralPressed = "rgb(10, 20, 30)";
const accentPressed = "rgb(40, 50, 60)";

const controls = [
  "nav-link",
  "nav-toggle",
  "nav-more",
  "choice-label",
  "option-fold",
  "table-more",
  "diff-toggle",
  "video-cover",
  "switch-off",
  "switch-on",
] as const;

type ControlId = (typeof controls)[number];

type Act =
  | { readonly op: "override"; readonly value: string | null }
  | { readonly op: "press"; readonly control: ControlId };

interface Step {
  readonly ui: Act;
}

interface Snap {
  readonly inherited: Readonly<Record<string, string>>;
  readonly controlled: Readonly<Record<string, string>>;
  readonly noHeadStretchTabIndex: number;
  readonly noHeadStretchLabelledBy: string | null;
  readonly pressed: {
    readonly control: ControlId;
    readonly background: string;
    readonly duration: string;
  } | null;
}

const ui = browser<void, Act, Snap>({
  viewport: { width: 1000, height: 1400 },
  act: async (page, action) => {
    if (action.op === "override") {
      await page.evaluate((value) => {
        if (value === null) {
          document.documentElement.style.removeProperty(
            "--gw-tap-highlight-color",
          );
        } else {
          document.documentElement.style.setProperty(
            "--gw-tap-highlight-color",
            value,
          );
        }

        delete document.body.dataset["pressed"];
      }, action.value);

      return;
    }

    const point = await page.evaluate((control) => {
      const target = ((): Element | null => {
        switch (control) {
          case "nav-link":
            return (
              document
                .querySelector("#nav")
                ?.shadowRoot?.querySelector(".link") ?? null
            );
          case "nav-toggle":
            return (
              document
                .querySelector("#nav")
                ?.shadowRoot?.querySelector(".toggle") ?? null
            );
          case "nav-more":
            return (
              document
                .querySelector("#nav")
                ?.shadowRoot?.querySelector(".more") ?? null
            );
          case "choice-label":
            return (
              document
                .querySelector("#choices")
                ?.shadowRoot?.querySelector("label") ?? null
            );
          case "option-fold":
            return (
              document
                .querySelector("#options")
                ?.shadowRoot?.querySelector(".fold") ?? null
            );
          case "table-more":
            return (
              document
                .querySelector("#table")
                ?.shadowRoot?.querySelector(".more") ?? null
            );
          case "diff-toggle":
            return (
              document
                .querySelector("#diff")
                ?.shadowRoot?.querySelector("button.toggle") ?? null
            );
          case "video-cover":
            return (
              document
                .querySelector("#video")
                ?.shadowRoot?.querySelector("button.cover") ?? null
            );
          case "switch-off":
            return document.querySelector("#sw-off > label");
          case "switch-on":
            return document.querySelector("#sw-on > label");
        }
      })();

      if (!(target instanceof HTMLElement)) return null;

      target.scrollIntoView({ block: "center" });
      const rect = target.getBoundingClientRect();

      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }, action.control);

    if (point === null) return;

    await page.mouse.move(point.x, point.y);
    await page.mouse.down();

    const measured = await page.evaluate((control) => {
      const styled = ((): Element | null => {
        switch (control) {
          case "nav-link":
            return (
              document
                .querySelector("#nav")
                ?.shadowRoot?.querySelector(".link") ?? null
            );
          case "nav-toggle":
            return (
              document
                .querySelector("#nav")
                ?.shadowRoot?.querySelector(".toggle") ?? null
            );
          case "nav-more":
            return (
              document
                .querySelector("#nav")
                ?.shadowRoot?.querySelector(".more") ?? null
            );
          case "choice-label":
            return (
              document
                .querySelector("#choices")
                ?.shadowRoot?.querySelector("label") ?? null
            );
          case "option-fold":
            return (
              document
                .querySelector("#options")
                ?.shadowRoot?.querySelector(".fold") ?? null
            );
          case "table-more":
            return (
              document
                .querySelector("#table")
                ?.shadowRoot?.querySelector(".more") ?? null
            );
          case "diff-toggle":
            return (
              document
                .querySelector("#diff")
                ?.shadowRoot?.querySelector(".head") ?? null
            );
          case "video-cover":
            return (
              document
                .querySelector("#video")
                ?.shadowRoot?.querySelector("button.cover .icon") ?? null
            );
          case "switch-off":
            return document.querySelector("#sw-off input");
          case "switch-on":
            return document.querySelector("#sw-on input");
        }
      })();

      if (!(styled instanceof Element)) return null;

      const style = getComputedStyle(styled);
      const duration = style.transitionDuration;

      // getAnimations() flushes the style, starting the color's transition,
      // which is finished by hand as tear holds the clock
      for (const animation of styled.getAnimations()) animation.finish();

      return {
        control,
        background: style.backgroundColor,
        duration,
      };
    }, action.control);

    // Move away before releasing so the press doesn't toggle state or open menus
    await page.mouse.move(1, 1);
    await page.mouse.up();

    await page.evaluate((value) => {
      document.body.dataset["pressed"] = JSON.stringify(value);
    }, measured);
  },
  observe: (page) =>
    page.evaluate(() => {
      const tap = (el: Element | null | undefined) =>
        el
          ? getComputedStyle(el).getPropertyValue("-webkit-tap-highlight-color")
          : "missing";

      const cardHref = document.querySelector("#card-href");
      const cardNoHead = document.querySelector("#card-nohead");
      const cardSlotted = document.querySelector("#card-slotted");
      const choices = document.querySelector("#choices");
      const table = document.querySelector("#table");
      const nav = document.querySelector("#nav");
      const options = document.querySelector("#options");
      const diff = document.querySelector("#diff");
      const video = document.querySelector("#video");
      const noHeadStretch = cardNoHead?.shadowRoot?.querySelector("a.stretch");

      const tableCells = table?.shadowRoot?.querySelectorAll(
        "tbody tr[data-press] > td",
      );

      return {
        inherited: {
          cardHrefLink: tap(document.querySelector("#card-href-a")),
          cardHrefBtn: tap(document.querySelector("#card-href-btn")),
          cardNoHeadLink: tap(document.querySelector("#card-nohead-a")),
          cardNoHeadBtn: tap(document.querySelector("#card-nohead-btn")),
          cardSlottedLink: tap(document.querySelector("#card-slotted-a")),
          cardSlottedBtn: tap(document.querySelector("#card-slotted-btn")),
          choiceDetailLink: tap(document.querySelector("#choice-a")),
          choiceDetailBtn: tap(document.querySelector("#choice-btn")),
          choicePicture: tap(
            choices?.shadowRoot?.querySelector("button.picture"),
          ),
          // The ⋮ here is a span, so it never lost the browser's highlight
          optionMore: tap(options?.shadowRoot?.querySelector(".more")),
          tableCellLink: tap(
            table?.shadowRoot?.querySelector("tbody tr[data-press] a[href]"),
          ),
        },
        controlled: {
          cardHrefStretch: tap(
            cardHref?.shadowRoot?.querySelector("a.stretch"),
          ),
          cardHrefTitle: tap(
            cardHref?.shadowRoot?.querySelector(".title a[href]"),
          ),
          cardNoHeadStretch: tap(noHeadStretch),
          cardSlottedStretch: tap(
            cardSlotted?.shadowRoot?.querySelector("a.stretch"),
          ),
          choiceLabel: tap(choices?.shadowRoot?.querySelector("label")),
          tablePlainCell: tap(tableCells?.[0]),
          tablePressBtn: tap(
            table?.shadowRoot?.querySelector("tbody tr[data-press] .press"),
          ),
          tableMore: tap(table?.shadowRoot?.querySelector(".more")),
          navLink: tap(nav?.shadowRoot?.querySelector(".link")),
          navToggle: tap(nav?.shadowRoot?.querySelector(".toggle")),
          navMore: tap(nav?.shadowRoot?.querySelector(".more")),
          optionFold: tap(options?.shadowRoot?.querySelector(".fold")),
          diffToggle: tap(diff?.shadowRoot?.querySelector("button.toggle")),
          videoCover: tap(video?.shadowRoot?.querySelector("button.cover")),
          switchLabel: tap(document.querySelector("#sw-off > label")),
          switchInput: tap(document.querySelector("#sw-off input")),
        },
        noHeadStretchTabIndex:
          noHeadStretch instanceof HTMLElement ? noHeadStretch.tabIndex : -2,
        noHeadStretchLabelledBy:
          noHeadStretch?.getAttribute("aria-labelledby") ?? null,
        pressed: document.body.dataset["pressed"]
          ? JSON.parse(document.body.dataset["pressed"])
          : null,
      };
    }),
});

interface Model {
  override: string | null;
  last: Act | null;
}

export default test<Step, Model, { ui: typeof ui }>({
  id: "tap-highlight",
  maxSteps: 6,
  hosts: { ui },
  state: () => ({ override: null, last: null }),
  choices: (): Choice<Step>[] => [
    choice<Step>({ ui: { op: "override", value: null } }),
    choice<Step>({ ui: { op: "override", value: overrideHighlight } }),
    ...controls.map((control) =>
      choice<Step>({ ui: { op: "press", control } }),
    ),
  ],
  act(w, { ui: action }) {
    w.state.last = action;

    if (action.op === "override") w.state.override = action.value;

    w.hosts.ui.send(action);
  },
  check(w) {
    const snap: Snap | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (snap === null) return;

    for (const [name, color] of Object.entries(snap.inherited)) {
      assert(
        color === htmlHighlight,
        `inherits-html-${name}`,
        `${name} computed ${color}, expected ${htmlHighlight}`,
      );
    }

    const expectedControl = w.state.override ?? transparentHighlight;

    for (const [name, color] of Object.entries(snap.controlled)) {
      assert(
        color === expectedControl,
        `controlled-${name}`,
        `${name} computed ${color}, expected ${expectedControl}`,
      );
    }

    assert(
      snap.noHeadStretchTabIndex === 0,
      "no-head-card-stretch-focusable",
      `tabIndex was ${snap.noHeadStretchTabIndex}`,
    );
    assert(
      snap.noHeadStretchLabelledBy === "body",
      "no-head-card-stretch-labelled",
      `aria-labelledby was ${JSON.stringify(snap.noHeadStretchLabelledBy)}`,
    );

    if (w.state.last?.op === "press") {
      const expectedBg =
        w.state.last.control === "switch-on" ? accentPressed : neutralPressed;

      assert(
        snap.pressed !== null && snap.pressed.background === expectedBg,
        `active-bg-${w.state.last.control}`,
        `${w.state.last.control} pressed background was ${snap.pressed?.background}, expected ${expectedBg}`,
      );
      assert(
        snap.pressed !== null &&
          snap.pressed.duration
            .split(",")
            .every((part) => part.trim() === "0.05s"),
        `active-duration-${w.state.last.control}`,
        `${w.state.last.control} pressed duration was ${snap.pressed?.duration}`,
      );
    }
  },
});

/** Runs in the page: one fixture for each tap-highlight and press case. */
export async function mount(root: HTMLElement) {
  await Promise.all([
    import("@timmo001/groundwork-ui/define/gw-card.js"),
    import("@timmo001/groundwork-ui/define/gw-choice-group.js"),
    import("@timmo001/groundwork-ui/define/gw-nav-list.js"),
    import("@timmo001/groundwork-ui/define/gw-table.js"),
    import("@timmo001/groundwork-ui/define/gw-option-list.js"),
    import("@timmo001/groundwork-ui/define/gw-diff.js"),
    import("@timmo001/groundwork-ui/define/gw-video.js"),
    import("@timmo001/groundwork-ui/define/gw-checkbox.js"),
  ]);

  const { setDiffsLoader } = await import("@timmo001/groundwork-ui/diffs.js");

  setDiffsLoader(() => import("@pierre/diffs"));

  const style = document.createElement("style");

  style.textContent = `
    html {
      -webkit-tap-highlight-color: ${htmlHighlight};
      --gw-color-fill-neutral-pressed: ${neutralPressed};
      --gw-color-fill-accent-pressed: ${accentPressed};
      --gw-color-fill-accent-resting: rgb(60, 70, 80);
      --gw-color-surface-default: rgb(250, 250, 250);
      --gw-color-surface-raised: rgb(245, 245, 245);
      --gw-color-surface-lower: rgb(235, 235, 235);
      --gw-motion-fast: 150ms;
      --gw-motion-normal: 200ms;
      --gw-motion-instant: 50ms;
      --gw-motion-easing: ease;
    }
    body { display: grid; gap: 12px; padding: 16px; }
  `;
  document.head.append(style);

  const svg =
    "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'/>";

  const makeSlotControls = (prefix: string) => {
    const wrap = document.createElement("div");
    const link = document.createElement("a");
    const btn = document.createElement("button");

    link.id = `${prefix}-a`;
    link.href = "#inner";
    link.textContent = "Inner link";
    btn.id = `${prefix}-btn`;
    btn.type = "button";
    btn.textContent = "Inner button";
    wrap.append(link, " ", btn);

    return wrap;
  };

  const cardHref = document.createElement("gw-card");

  cardHref.id = "card-href";
  cardHref.setAttribute("heading", "Linked card");
  cardHref.setAttribute("href", "#card");
  cardHref.append(makeSlotControls("card-href"));

  const cardNoHead = document.createElement("gw-card");

  cardNoHead.id = "card-nohead";
  cardNoHead.setAttribute("href", "#card-body");
  cardNoHead.append(makeSlotControls("card-nohead"));

  const cardSlotted = document.createElement("gw-card");
  const headLink = document.createElement("a");

  cardSlotted.id = "card-slotted";
  headLink.slot = "heading";
  headLink.href = "#slotted";
  headLink.textContent = "Slotted heading";
  cardSlotted.append(headLink, makeSlotControls("card-slotted"));

  const choices = document.createElement("gw-choice-group");
  const detail = document.createElement("div");

  choices.id = "choices";
  choices.setAttribute("label", "Pick one");
  choices.options = [
    {
      value: "a",
      label: "Choice A",
      picture: { src: svg, alt: "Sample" },
    },
  ];
  detail.slot = "detail-a";
  detail.append(makeSlotControls("choice"));
  choices.append(detail);

  const table = document.createElement("gw-table");

  table.id = "table";
  table.setAttribute("row-key", "id");
  table.setAttribute("pressable-rows", "");
  table.setAttribute("menu-trigger", "always");
  table.menu = [{ value: "edit", label: "Edit" }];
  table.columns = [
    { id: "name", header: "Name" },
    {
      id: "link",
      header: "Link",
      cell: () => {
        const a = document.createElement("a");

        a.href = "#cell";
        a.textContent = "Cell link";

        return a;
      },
    },
  ];
  table.rows = [{ id: "1", name: "Alpha" }];

  const nav = document.createElement("gw-nav-list");

  nav.id = "nav";
  nav.setAttribute("menu-trigger", "always");
  nav.items = [
    {
      value: "n1",
      label: "Home",
      href: "#home",
      menu: [{ value: "edit", label: "Edit" }],
      children: [{ value: "n2", label: "Child", href: "#child" }],
    },
  ];

  const options = document.createElement("gw-option-list");

  options.id = "options";
  options.setAttribute("menu-trigger", "always");
  options.foldable = true;
  options.options = [
    {
      value: "p1",
      label: "Parent",
      menu: [{ value: "edit", label: "Edit" }],
      children: [{ value: "c1", label: "Child" }],
    },
  ];

  const diff = document.createElement("gw-diff");

  diff.id = "diff";
  diff.patch =
    "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-a\n+b\n";

  const video = document.createElement("gw-video");

  video.id = "video";
  video.style.width = "320px";
  video.style.height = "180px";
  video.setAttribute("poster", svg);

  const swOff = document.createElement("gw-switch");

  swOff.id = "sw-off";
  swOff.setAttribute("label", "Off switch");

  const swOn = document.createElement("gw-switch");

  swOn.id = "sw-on";
  swOn.setAttribute("label", "On switch");
  swOn.setAttribute("checked", "");

  root.append(
    cardHref,
    cardNoHead,
    cardSlotted,
    choices,
    table,
    nav,
    options,
    diff,
    video,
    swOff,
    swOn,
  );

  // The diff draws its files once its renderer has loaded
  for (
    let tries = 0;
    tries < 250 && diff.shadowRoot?.querySelector("button.toggle") === null;
    tries++
  ) {
    await new Promise((done) => setTimeout(done, 20));
  }
}
