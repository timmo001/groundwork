/**
 * A tear model test for `gw-markdown`'s pictures in Chromium, with a
 * `resolveImage`: whatever changes and whenever an answer comes, only an
 * answer the app is still asked for is loaded, never the text's own address,
 * and a press sends the pressed picture. A mistake here would show the wrong,
 * or a private, picture. An open fold, and the picture in it, stay as they are
 * while the text around them changes. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

/** Sets a text, answers a waiting call, presses a picture or opens the fold. */
interface Act {
  readonly text?: number;
  readonly answer?: number;
  readonly press?: number;
  readonly unfold?: boolean;
}

interface Picture {
  readonly name: string;
  /** Which call the address came from, or the address when not from one. */
  readonly from: string;
}

interface Seen {
  readonly pictures: readonly Picture[];
  /** The call each name's picture should show, once it has answered. */
  readonly latest: Record<string, string>;
  /** Addresses in the text that were requested. */
  readonly asked: readonly string[];
  readonly pressed: Picture | null;
  readonly sent: Picture | null;
  /** An open fold that the next text also had, but shut or redrew. */
  readonly lost: boolean;
}

/** What the page keeps between actions. */
interface Kept {
  readonly calls: { readonly answer: () => void }[];
  readonly latest: Record<string, string>;
  pressed: Picture | null;
  sent: Picture | null;
  lost: boolean;
}

declare global {
  interface Window {
    pictures: Kept;
  }
}

const page = browser<void, Act, Seen>({
  viewport: { width: 700, height: 900 },
  act: (tab, act) =>
    tab.evaluate(async (act) => {
      const kept = window.pictures;
      const markdown = document.querySelector("gw-markdown");
      const root = markdown?.shadowRoot;

      if (!markdown || !root) return;

      const buttons = root.querySelectorAll("button");

      const texts = [
        "![a](/text/a.png) ![b](/text/b.png)",
        "![b](/text/b.png)\n\n![c](/text/c.png)",
        "A ![a](/text/a.png) among words\n\n![c](/text/c.png) ![a](/text/a.png)",
        "No pictures",
        "<details>\n<summary>Log</summary>\n\n![a](/text/a.png)\n\n</details>",
        "Intro\n\n![b](/text/b.png)\n\n<details>\n<summary>Log</summary>\n\n![a](/text/a.png)\n\nMore\n\n</details>",
      ];

      // The fold, its picture and whether it's open, before anything changes
      const fold = root.querySelector("gw-expansion");
      const inside = fold?.querySelector("img");
      const open = fold?.shadowRoot?.querySelector("details")?.open;

      kept.pressed = null;
      kept.sent = null;
      kept.lost = false;

      if (act.unfold && !open) {
        fold?.shadowRoot?.querySelector("summary")?.click();
      }

      if (act.text !== undefined) {
        markdown.content = texts[act.text] ?? "";
      }

      // Every call can answer late, again and after its signal aborted
      if (act.answer !== undefined) {
        kept.calls.at(-1 - (act.answer % (kept.calls.length || 1)))?.answer();
      }

      const button = buttons[(act.press ?? 0) % (buttons.length || 1)];
      const img = button?.querySelector("img");

      if (act.press !== undefined && button && img) {
        kept.pressed = { name: img.alt, from: img.src.split("#")[1] ?? "" };
        button.click();
      }

      // Tear holds timers while this runs, so only the queued work is waited on
      await markdown.updateComplete;
      await new Promise<void>((done) => queueMicrotask(done));

      // The texts from the fifth on have the fold
      if (open && (act.text ?? 0) >= 4) {
        const now = root.querySelector("gw-expansion");

        kept.lost =
          now !== fold ||
          !now?.shadowRoot?.querySelector("details")?.open ||
          (inside ? now.querySelector("img") !== inside : false);
      }
    }, act),
  observe: (tab) =>
    tab.evaluate(() => {
      const root = document.querySelector("gw-markdown")?.shadowRoot;

      return {
        pictures: [...(root?.querySelectorAll("img") ?? [])].map((img) => ({
          name: img.alt,
          from: img.src.split("#")[1] ?? img.src,
        })),
        latest: window.pictures.latest,
        asked: performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((name) => name.includes("/text/")),
        pressed: window.pictures.pressed,
        sent: window.pictures.sent,
        lost: window.pictures.lost,
      };
    }),
});

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

export default test<Step, { asked: boolean }, { ui: typeof page }>({
  id: "markdown-pictures",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ asked: false }),
  choices: (): Choice<Step>[] => [
    ...[0, 1, 2, 3, 4, 5].map((text) => choice<Step>({ ui: { text } })),
    choice<Step>({ ui: { unfold: true } }),
    ...[0, 1, 2, 3].map((answer) => choice<Step>({ ui: { answer } })),
    ...[0, 1, 2].map((press) => choice<Step>({ ui: { press } })),
  ],
  act(w, { ui }) {
    w.state.asked = true;
    w.hosts.ui.send(ui);
  },
  check(w) {
    // Tear hands a browser host's snapshot over untyped
    const seen: Seen | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (!w.state.asked || seen === null) return;

    const all = JSON.stringify(seen);

    assert(seen.asked.length === 0, "only-the-answer-loads", all);
    assert(!seen.lost, "an-open-fold-stays", all);

    for (const { name, from } of seen.pictures) {
      assert(from === seen.latest[name], "late-answers-dropped", all);
    }

    if (seen.pressed !== null) {
      assert(
        seen.sent?.name === seen.pressed.name &&
          seen.sent.from === seen.pressed.from,
        "press-sends-the-pressed",
        all,
      );
    }
  },
});

/** Runs in the page: a `gw-markdown` whose calls wait to be answered. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-markdown.js");

  const kept: Kept = {
    calls: [],
    latest: {},
    pressed: null,
    sent: null,
    lost: false,
  };

  const markdown = document.createElement("gw-markdown");

  window.pictures = kept;
  markdown.imagesOpen = true;
  markdown.resolveImage = (src, signal) =>
    new Promise((resolve) => {
      const name = src.slice("/text/".length, -".png".length);
      const call = `${name}-${kept.calls.length}`;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"/>`;

      signal.addEventListener("abort", () => delete kept.latest[name]);
      kept.latest[name] = call;
      kept.calls.push({
        answer: () =>
          resolve({
            src: `data:image/svg+xml,${encodeURIComponent(svg)}#${call}`,
          }),
      });
    });
  markdown.addEventListener("gw-image-open", (event) => {
    if (!(event instanceof CustomEvent)) return;

    const image = event.detail.images[event.detail.index];

    kept.sent = { name: image.name, from: image.src.split("#")[1] };
  });
  root.append(markdown);
}
