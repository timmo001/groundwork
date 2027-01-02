/**
 * A tear model test for `gw-image-viewer` in Chromium: opening it from a
 * button, stepping through pictures of different sizes, switching between
 * the whole picture and its actual size, resizing the window to 1440, 2560 and
 * phone widths, and closing it with Esc, the close button or a press on the
 * margin. Whole, a picture is never bigger than the window's area or its own
 * size, and touches the area unless it's at its own size; at actual size it's
 * its own size in CSS pixels, a drag pans it and the browser keeps its pinch.
 * Stepping shows the next picture whole, stops at the ends with the buttons
 * disabled and the count right, and closing returns the focus to the button
 * that opened it. A closing viewer keeps its picture and a phone's controls
 * until the fade ends, and a reopen during it keeps them. Inside a dialog its
 * keys still work and closing it leaves the dialog open. `bun scripts/test.ts
 * browser image-viewer` runs it. Its pictures are drawn in the page.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "open"; readonly index: number }
  | { readonly op: "step"; readonly by: -1 | 1; readonly via: "key" | "button" }
  | { readonly op: "toggle"; readonly via: "key" | "button" | "press" }
  | { readonly op: "pan" }
  | { readonly op: "drag" }
  | { readonly op: "wait" }
  | { readonly op: "above" }
  /** Opens a second viewer inside a dialog, steps it and closes it with Esc. */
  | { readonly op: "inside" }
  /** Takes its pictures away and gives the same ones back. */
  | { readonly op: "refill" }
  | { readonly op: "resize"; readonly width: number; readonly height: number }
  | { readonly op: "close"; readonly via: "key" | "button" | "margin" };

interface Rect {
  readonly width: number;
  readonly height: number;
}

interface Snap {
  readonly open: boolean;
  /** Whether a picture is still loading, so its size isn't settled. */
  readonly loading: boolean;
  readonly index: number;
  readonly count: number;
  readonly countText: string;
  readonly phone: boolean;
  /** Whether the controls over a phone's picture have slid away. */
  readonly controlsHidden: boolean;
  /** Whether the header bar is overlaid at the bottom of the stage. */
  readonly barOver: boolean;
  /** Top edge of the header bar, in viewport pixels. */
  readonly barTop: number;
  /** Height of the dialog, in viewport pixels. */
  readonly dialogHeight: number;
  readonly picture: Rect | null;
  readonly natural: Rect | null;
  readonly area: Rect;
  readonly pressed: boolean;
  /** Whether the surface's picture can pan by dragging. */
  readonly movable: boolean;
  /** Computed `touch-action` on the surface, which must keep browser pinch-zoom. */
  readonly touchAction: string;
  /** Whether Actual size shows, which it does for a picture bigger than it. */
  readonly toggle: boolean;
  readonly previousDisabled: boolean;
  readonly nextDisabled: boolean;
  /** Whether the focus is on the button that opened it. */
  readonly onOpener: boolean;
  /** Where the viewer inside a dialog was stepped to, and what stayed open after Esc. */
  readonly inside: string;
  /** Whether a picture showed after its pictures were taken away and given back. */
  readonly refilled: boolean;
  /** Outcome of dragging a zoomed picture. */
  readonly dragged: string;
  /** What has the focus, for a failure's report. */
  readonly focus: string;
}

/** The snapshot before this step, and the step. */
interface State {
  prev: Snap | null;
  last: Act | null;
  /** Whether the viewer was reopened while its previous close fade was still running. */
  reopenedFast: boolean;
}

const sizes: readonly Rect[] = [
  { width: 1440, height: 900 },
  { width: 2560, height: 1300 },
  { width: 390, height: 844 },
  { width: 900, height: 700 },
];

const page = browser<void, Act, string>({
  viewport: { width: 1440, height: 900 },
  act: async (tab, action) => {
    if (action.op === "open") {
      await tab.evaluate((index) => {
        const opener = document.querySelector("#opener");

        if (opener instanceof HTMLElement) {
          opener.dataset.index = String(index);
          opener.focus();
          opener.click();
        }
      }, action.index);
    } else if (action.op === "step") {
      if (action.via === "key") {
        await tab.keyboard.press(action.by < 0 ? "ArrowLeft" : "ArrowRight");
      } else {
        await tab
          .locator(`#viewer [part=${action.by < 0 ? "previous" : "next"}]`)
          .click();
      }
    } else if (action.op === "toggle") {
      if (action.via === "key") await tab.keyboard.press("z");
      else if (action.via === "button") {
        await tab.locator("#viewer [part=actual]").click();
      } else {
        const box = await tab.locator("#viewer [part=image]").boundingBox();

        if (box !== null) {
          await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        }
      }
    } else if (action.op === "pan") {
      await tab.keyboard.press("ArrowDown");
    } else if (action.op === "drag") {
      const plan = await tab.evaluate(() => {
        const root = document.querySelector("#viewer")?.shadowRoot;
        const surface = root?.querySelector(".surface");
        const image = root?.querySelector("img");

        if (!surface || !image) return null;

        const area = surface.getBoundingClientRect();
        const box = image.getBoundingClientRect();

        const dx =
          box.right - area.right > 20
            ? -60
            : area.left - box.left > 20
              ? 60
              : 0;

        const dy =
          box.bottom - area.bottom > 20
            ? -60
            : area.top - box.top > 20
              ? 60
              : 0;

        return {
          cx: area.left + area.width / 2,
          cy: area.top + area.height / 2,
          dx,
          dy,
          beforeX: box.left,
          beforeY: box.top,
        };
      });

      if (plan !== null && (plan.dx !== 0 || plan.dy !== 0)) {
        await tab.mouse.move(plan.cx, plan.cy);
        await tab.mouse.down();
        await tab.mouse.move(plan.cx + plan.dx, plan.cy + plan.dy, {
          steps: 4,
        });
        await tab.mouse.up();
        await tab.evaluate(({ beforeX, beforeY }) => {
          const image = document
            .querySelector("#viewer")
            ?.shadowRoot?.querySelector("img");

          const after = image?.getBoundingClientRect();

          document.body.dataset.dragged =
            after !== undefined &&
            (Math.abs(after.left - beforeX) > 2 ||
              Math.abs(after.top - beforeY) > 2)
              ? "moved"
              : "still";
        }, plan);
      } else {
        await tab.evaluate(() => {
          document.body.dataset.dragged = "skipped";
        });
      }
    } else if (action.op === "wait") {
      await tab.evaluate(() => {
        const dialog = document
          .querySelector("#viewer")
          ?.shadowRoot?.querySelector("dialog");

        for (const animation of dialog?.getAnimations() ?? []) {
          animation.finish();
        }
      });
    } else if (action.op === "above") {
      // A dialog opened over the viewer takes the keys, and Esc closes only it
      await tab.evaluate(() => {
        document.querySelector("gw-dialog")?.show();
      });

      for (const key of ["ArrowRight", "ArrowLeft", "z", "ArrowDown"]) {
        await tab.keyboard.press(key);
      }

      await tab.keyboard.press("Escape");
    } else if (action.op === "inside") {
      await tab.evaluate(() => {
        // The one around the second viewer comes after the one over the first
        const around = document.querySelectorAll("gw-dialog")[1];
        const nested = around?.querySelector("gw-image-viewer");

        around?.show();
        nested?.show(nested.images);
      });
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Escape");
      await tab.evaluate(() => {
        const around = document.querySelectorAll("gw-dialog")[1];
        const nested = around?.querySelector("gw-image-viewer");

        // The native dialogs close with the key, before their `close` events
        // set `open`
        const state = (element: Element | null | undefined) =>
          element?.shadowRoot?.querySelector("dialog")?.open
            ? "open"
            : "closed";

        document.body.dataset.inside = `at ${nested?.index}, dialog ${state(around)}, viewer ${state(nested)}`;
        nested?.close();
        around?.close();
      });
    } else if (action.op === "refill") {
      await tab.evaluate(async () => {
        const viewer = document.querySelector("gw-image-viewer");

        if (viewer === null) return;

        const { images } = viewer;

        viewer.images = [];
        await viewer.updateComplete;
        viewer.images = images;
        await viewer.updateComplete;

        const image = () => viewer.shadowRoot?.querySelector("img") ?? null;

        // A blank viewer looks the same as one still loading, so give it time
        for (let turn = 0; turn < 200 && image() === null; turn += 1) {
          await fetch("data:,");
        }

        document.body.dataset.refilled = String(image() !== null);
      });
    } else if (action.op === "resize") {
      await tab.setViewportSize({
        width: action.width,
        height: action.height,
      });
    } else if (action.via === "key") await tab.keyboard.press("Escape");
    else if (action.via === "button") {
      await tab.locator("#viewer [part=close]").click();
    } else await tab.mouse.click(4, 4);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const viewer = document.querySelector("gw-image-viewer");
      const root = viewer?.shadowRoot;
      const surface = root?.querySelector(".surface");
      const dialog = root?.querySelector("dialog");

      const rectOf = (element: Element | null | undefined) => {
        const box = element?.getBoundingClientRect();

        return box === undefined
          ? null
          : { width: box.width, height: box.height };
      };

      const image = root?.querySelector("img") ?? null;
      const buttons = [...(root?.querySelectorAll("gw-button") ?? [])];

      const button = (part: string) =>
        buttons.find((each) => each.getAttribute("part") === part);

      let active: Element | null = document.activeElement;

      while (active?.shadowRoot?.activeElement)
        active = active.shadowRoot.activeElement;

      const count = viewer?.images.length ?? 0;

      const header = root?.querySelector("header");

      return JSON.stringify({
        open: dialog?.open ?? false,
        loading:
          surface?.hasAttribute("data-loading") === true ||
          (dialog?.open === true &&
            image === null &&
            root?.querySelector("p")?.hidden !== false),
        index: viewer?.index ?? 0,
        count,
        countText: root?.querySelector(".count")?.textContent ?? "",
        phone: dialog?.dataset.placement === "phone",
        controlsHidden: header?.hasAttribute("data-hidden") === true,
        barOver: header?.hasAttribute("data-over") === true,
        barTop: header?.getBoundingClientRect().top ?? 0,
        dialogHeight: dialog?.getBoundingClientRect().height ?? 0,
        picture: rectOf(image),
        natural:
          image === null
            ? null
            : { width: image.naturalWidth, height: image.naturalHeight },
        area: rectOf(surface) ?? { width: 0, height: 0 },
        pressed: button("actual")?.pressed ?? false,
        movable: surface?.hasAttribute("data-movable") === true,
        touchAction: surface ? getComputedStyle(surface).touchAction : "",
        toggle: button("actual")?.hidden === false,
        previousDisabled: button("previous")?.disabled ?? false,
        nextDisabled: button("next")?.disabled ?? false,
        onOpener: active?.id === "opener",
        inside: document.body.dataset.inside ?? "",
        refilled: document.body.dataset.refilled !== "false",
        dragged: document.body.dataset.dragged ?? "",
        focus: active?.className || active?.id || active?.localName || "",
      });
    }),
});

/** The page's snapshot, from the JSON `observe` writes. */
const parseSnap = (json: string): Snap => JSON.parse(json);

/**
 * The page's snapshot, or `undefined` before the page has one. Tear hands
 * a browser host's snapshot over untyped, so it comes through JSON once to
 * arrive as the string `observe` wrote.
 */
const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  return json === null ? undefined : parseSnap(json);
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

/** How near two sizes in CSS pixels are to count as the same. */
const slack = 1;

export default test<Step, State, { ui: typeof page }>({
  id: "image-viewer",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ prev: null, last: null, reopenedFast: false }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const resizes = sizes.map((size) => step({ op: "resize", ...size }));

    if (snap?.open !== true) {
      return [
        ...[0, 1, 2, 3].map((index) => step({ op: "open", index }, 3)),
        ...(snap?.picture !== null && snap !== undefined
          ? [step({ op: "wait" }, 4)]
          : []),
        step({ op: "inside" }),
        ...resizes,
      ];
    }

    // Over a phone's picture the controls slide away, and a press where they
    // were lands on the picture, so only the keys reach them then
    const buttons = !snap.controlsHidden;

    return [
      step({ op: "step", by: 1, via: "key" }, 3),
      step({ op: "step", by: -1, via: "key" }, 3),
      ...(buttons
        ? [
            step({ op: "step", by: 1, via: "button" }, 2),
            step({ op: "step", by: -1, via: "button" }, 2),
          ]
        : []),
      step({ op: "toggle", via: "key" }, 3),
      ...(snap.toggle && buttons
        ? [step({ op: "toggle", via: "button" }, 2)]
        : []),
      ...(snap.phone ? [] : [step({ op: "toggle", via: "press" }, 2)]),
      step({ op: "pan" }),
      ...(snap.pressed && snap.movable ? [step({ op: "drag" }, 2)] : []),
      ...(w.state.reopenedFast ? [step({ op: "wait" }, 6)] : []),
      step({ op: "above" }),
      step({ op: "refill" }),
      step({ op: "close", via: "key" }, 2),
      ...(buttons ? [step({ op: "close", via: "button" }, 2)] : []),
      ...(snap.phone || snap.pressed
        ? []
        : [step({ op: "close", via: "margin" })]),
      ...resizes,
    ];
  },
  act(w, { ui }) {
    const prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;

    w.state.prev = prev;
    w.state.last = ui;

    if (ui.op === "open") {
      w.state.reopenedFast = prev?.open === false && prev.picture !== null;
    } else if (ui.op === "wait" || ui.op === "close") {
      w.state.reopenedFast = false;
    }

    if (ui.op === "wait") w.env.advance(700);

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { prev, last } = w.state;

    if (snap === undefined || last === null) return;

    if (last.op === "inside") {
      assert(
        snap.inside === "at 1, dialog open, viewer closed",
        "works-inside-a-dialog",
        `the arrow and Esc left the viewer in a dialog ${snap.inside}`,
      );
    }

    if (last.op === "refill") {
      assert(
        snap.refilled,
        "refills",
        "its pictures taken away and given back left it blank",
      );
    }

    if (last.op === "drag" && snap.dragged !== "skipped") {
      assert(
        snap.dragged === "moved",
        "zoomed-drag-pans",
        `dragging a zoomed picture left it ${snap.dragged}`,
      );
    }

    if (!snap.open) {
      if (prev?.open === true && last.op === "close") {
        assert(
          snap.onOpener,
          "focus-returns",
          "the focus didn't go back to the button that opened it",
        );

        if (prev.picture !== null && !prev.loading) {
          assert(
            snap.picture !== null,
            "closing-keeps-picture",
            "the picture disappeared before the closing transition ended",
          );

          if (prev.phone) {
            assert(
              snap.barOver && snap.barTop > snap.dialogHeight / 2,
              "closing-keeps-phone-bar",
              `phone control bar jumped while closing: barOver=${snap.barOver}, top=${snap.barTop} of ${snap.dialogHeight}`,
            );
          }
        }
      }

      if (last.op === "wait") {
        assert(
          snap.picture === null && !snap.barOver,
          "closed-tears-down",
          `closing transition ended without tearing down: picture=${snap.picture !== null}, barOver=${snap.barOver}`,
        );
      }

      return;
    }

    if (last.op === "wait") {
      assert(
        snap.picture !== null && (!snap.phone || snap.barOver),
        "fast-reopen-keeps-picture-and-bar",
        `pending teardown tore down a reopened viewer: picture=${snap.picture !== null}, phone=${snap.phone}, barOver=${snap.barOver}`,
      );
    }

    assert(
      snap.touchAction === "pinch-zoom",
      "pinch-zoom-never-blocked",
      `surface touch-action is ${snap.touchAction}, not pinch-zoom${snap.pressed ? " while zoomed" : ""}`,
    );

    const { picture, natural, area } = snap;

    if (snap.loading || picture === null || natural === null) return;

    if (snap.pressed) {
      assert(
        Math.abs(picture.width - natural.width) <= slack &&
          Math.abs(picture.height - natural.height) <= slack,
        "actual-is-natural",
        `at actual size it's ${picture.width} by ${picture.height}, not ${natural.width} by ${natural.height}`,
      );
    } else {
      assert(
        picture.width <= natural.width + slack &&
          picture.height <= natural.height + slack,
        "never-upscaled",
        `it's ${picture.width} by ${picture.height}, past its own ${natural.width} by ${natural.height}`,
      );
      assert(
        picture.width <= area.width + slack &&
          picture.height <= area.height + slack,
        "fits-the-window",
        `it's ${picture.width} by ${picture.height} in ${area.width} by ${area.height}`,
      );

      const touches =
        Math.abs(picture.width - area.width) <= slack ||
        Math.abs(picture.height - area.height) <= slack;

      const atOwnSize =
        Math.abs(picture.width - natural.width) <= slack &&
        Math.abs(picture.height - natural.height) <= slack;

      assert(
        touches || atOwnSize,
        "as-large-as-fits",
        `it's ${picture.width} by ${picture.height}, neither filling the ${area.width} by ${area.height} area nor its own size`,
      );
      assert(
        snap.toggle === !atOwnSize,
        "toggle-only-when-bigger",
        `Actual size is ${snap.toggle ? "shown" : "hidden"} at ${picture.width} by ${picture.height} of ${natural.width} by ${natural.height}`,
      );
    }

    assert(
      snap.countText === `${snap.index + 1} / ${snap.count}`,
      "count",
      `the count says ${snap.countText} at ${snap.index} of ${snap.count}`,
    );
    assert(
      snap.previousDisabled === (snap.index === 0),
      "previous-disabled-at-start",
      `Previous is ${snap.previousDisabled ? "off" : "on"} at ${snap.index}`,
    );
    assert(
      snap.nextDisabled === (snap.index === snap.count - 1),
      "next-disabled-at-end",
      `Next is ${snap.nextDisabled ? "off" : "on"} at ${snap.index} of ${snap.count}`,
    );

    if (last.op === "open") {
      assert(
        snap.index === last.index && !snap.pressed,
        "opens-whole-on-the-picture",
        `it opened at ${snap.index}${snap.pressed ? " zoomed" : ""}`,
      );
    }

    if (last.op === "step" && prev?.open === true) {
      const wanted = Math.min(
        Math.max(prev.index + last.by, 0),
        prev.count - 1,
      );

      assert(
        snap.index === wanted,
        "steps",
        `stepping ${last.by} from ${prev.index} went to ${snap.index}`,
      );

      if (wanted !== prev.index) {
        assert(
          !snap.pressed,
          "stepping-shows-whole",
          "the next picture opened zoomed",
        );
      }
    }

    if (last.op === "above" && prev?.open === true) {
      assert(
        snap.index === prev.index && snap.pressed === prev.pressed,
        "overlay-above-eats-no-keys",
        `a dialog over it let the keys through: ${prev.index} to ${snap.index}, ${prev.pressed ? "actual" : "whole"} to ${snap.pressed ? "actual" : "whole"}`,
      );
    }

    if (last.op === "toggle" && prev?.open === true && prev.toggle) {
      assert(
        snap.pressed !== prev.pressed,
        "toggles",
        `it stayed ${snap.pressed ? "at actual size" : "whole"}`,
      );
    }
  },
});

/** A picture of `width` by `height` as a PNG address, with a grid so its pixels show. */
const drawn = (width: number, height: number, hue: number) => {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (context === null) return "";

  const gradient = context.createLinearGradient(0, 0, width, height);

  gradient.addColorStop(0, `hsl(${hue} 60% 30%)`);
  gradient.addColorStop(1, `hsl(${hue + 60} 60% 55%)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = "rgb(255 255 255 / 40%)";
  context.lineWidth = 1;

  for (let x = 0; x < width; x += 100) {
    context.beginPath();
    context.moveTo(x + 0.5, 0);
    context.lineTo(x + 0.5, height);
    context.stroke();
  }

  context.fillStyle = "white";
  context.font = "32px sans-serif";
  context.fillText(`${width} × ${height}`, 24, 56);

  return canvas.toDataURL("image/png");
};

/** Runs in the page: a button that opens the viewer on four pictures of different sizes. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-image-viewer.js");
  await import("@timmo001/groundwork-ui/define/gw-dialog.js");

  // Give the closing fade a real transition so mid-fade checks catch premature teardown
  document.documentElement.style.setProperty("--gw-motion-normal", "600ms");
  document.documentElement.style.setProperty("--gw-motion-easing", "ease");

  const opener = document.createElement("button");

  opener.id = "opener";
  opener.textContent = "Open";

  const viewer = document.createElement("gw-image-viewer");

  // The other viewer, inside the dialog, has none
  viewer.id = "viewer";

  const above = document.createElement("gw-dialog");

  above.heading = "Above";
  above.textContent = "Over the viewer";

  const images = [
    { src: drawn(3000, 1800, 200), name: "A large screenshot" },
    { src: drawn(400, 300, 20), name: "A small picture" },
    { src: drawn(1000, 2400, 120), name: "A tall screenshot" },
    { src: drawn(2600, 700, 300), name: "A wide screenshot" },
  ];

  opener.addEventListener("click", () => {
    viewer.show(images, Number(opener.dataset.index ?? 0));
  });

  const around = document.createElement("gw-dialog");
  const nested = document.createElement("gw-image-viewer");

  nested.images = images.slice(0, 2);
  around.id = "around";
  around.heading = "Around";
  around.append(nested);
  root.append(opener, viewer, above, around);
}
