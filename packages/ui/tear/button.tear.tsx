/**
 * A tear model test for a wrapping `gw-button` in Chromium, inside a narrow
 * parent with a long label and a description: nothing overflows, the label is
 * the button's name and the description its description, and loading keeps
 * the box. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

interface Act {
  readonly width: number;
  readonly loading: boolean;
}

interface Snap {
  readonly overflow: number;
  readonly height: number;
  readonly lines: number;
  readonly tree: string;
  readonly describedBy: string;
}

const label =
  "Always keep /srv/backups/nightly/a-very-long-unbroken-directory-name-that-cannot-fit";

const description = "Only these exact words.";

/** Each width's box before loading, to compare with its box while loading. */
const rest = new Map<number, number>();

const page = browser<void, Act, Snap>({
  viewport: { width: 900, height: 700 },
  act: async (tab, { width, loading }) => {
    await tab.evaluate(
      ([width, loading]) => {
        const box = document.getElementById("box");
        const button = document.querySelector("gw-button");

        if (box) box.style.width = `${width}px`;

        if (button) button.loading = loading === 1;
      },
      [width, loading ? 1 : 0],
    );
  },
  observe: async (tab) => ({
    ...(await tab.evaluate(() => {
      const button = document.querySelector("gw-button");
      const control = button?.shadowRoot?.querySelector("[part=button]");
      const text = button?.shadowRoot?.querySelector("[part=text]");
      const box = document.querySelector("#box");

      return {
        describedBy:
          button?.shadowRoot?.getElementById(
            control?.getAttribute("aria-describedby") ?? "",
          )?.textContent ?? "",
        overflow: Math.max(
          (control?.scrollWidth ?? 0) - (control?.clientWidth ?? 0),
          (control?.getBoundingClientRect().width ?? 0) -
            (box?.getBoundingClientRect().width ?? 0),
        ),
        height: control?.getBoundingClientRect().height ?? 0,
        lines:
          (text?.getBoundingClientRect().height ?? 0) /
          Number.parseFloat(text ? getComputedStyle(text).lineHeight : "1"),
      };
    })),
    tree: await tab.locator("#box").ariaSnapshot(),
  }),
});

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

export default test<Step, { last: Act | null }, { ui: typeof page }>({
  id: "button",
  maxSteps: 4,
  hosts: { ui: page },
  state: () => ({ last: null }),
  choices: (): Choice<Step>[] =>
    [160, 320].flatMap((width) =>
      [false, true].map((loading) => choice<Step>({ ui: { width, loading } })),
    ),
  act(w, { ui }) {
    w.state.last = ui;
    w.hosts.ui.send(ui);
  },
  check(w) {
    // Tear hands a browser host's snapshot over untyped
    const snap: Snap | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (w.state.last === null || snap === null) return;

    const { width, loading } = w.state.last;

    assert(
      snap.overflow <= 0.5,
      "nothing-overflows",
      `${snap.overflow}px over`,
    );
    assert(snap.lines > 1.5, "label-wraps", `${snap.lines} lines`);
    assert(
      snap.tree.includes(`button "${label}"`),
      "name-is-the-label",
      snap.tree,
    );
    assert(
      snap.describedBy === description,
      "described-by-the-description",
      `described by ${JSON.stringify(snap.describedBy)}`,
    );

    const before = rest.get(width);

    if (!loading) rest.set(width, snap.height);
    else if (before !== undefined) {
      assert(
        Math.abs(snap.height - before) < 0.5,
        "loading-keeps-size",
        `${before}px, then ${snap.height}px`,
      );
    }
  },
});

/** Runs in the page: a wrapping button with a description in a narrow box. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-button.js");

  const box = document.createElement("div");
  const button = document.createElement("gw-button");

  box.id = "box";
  box.style.width = "320px";
  button.wrap = true;
  button.textContent = label;
  button.description = description;
  box.append(button);
  root.append(box);
}
