/**
 * A tear model test for comments in Chromium: the store, `gw-annotation-card`
 * and `gw-annotation-bar` together. It writes comments through the card, some
 * left empty, some typed while the card opens and moved straight after, some
 * at once with a second store as another tab would, deletes them, reloads,
 * presses Send twice and from that other tab, and answers sent or failed. An
 * empty comment leaves nothing, what was typed is still there after a reload,
 * no two share a number, one send is under way at a time however often it's
 * pressed, and a failure keeps it all. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "write"; readonly text: string }
  | { readonly op: "typeAhead"; readonly text: string }
  | { readonly op: "both"; readonly text: string }
  | { readonly op: "delete"; readonly at: number }
  | { readonly op: "reload" }
  | { readonly op: "send" }
  | { readonly op: "otherTab" }
  | { readonly op: "answer"; readonly ok: boolean };

interface Snap {
  /** The list's texts, top to bottom. */
  readonly texts: readonly string[];
  readonly count: string;
  readonly hidden: boolean;
  /** How often the app's `send` was called. */
  readonly calls: number;
  readonly numbers: readonly number[];
  /** What the card's field held, reopened on the last comment. */
  readonly field: string | null;
}

interface State {
  comments: { text: string; sent: boolean; going: boolean }[];
  sending: boolean;
  calls: number;
  next: number;
}

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, action) => {
    await tab.evaluate(async (detail) => {
      const waits: Promise<void>[] = [];

      document.dispatchEvent(
        new CustomEvent("test-step", { detail: { ...detail, waits } }),
      );
      await Promise.all(waits);
    }, action);
  },
  observe: (tab) => tab.evaluate(() => document.body.dataset["snap"] ?? "null"),
});

const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  if (json === null) return undefined;

  const snap: Snap | null = JSON.parse(json);

  return snap ?? undefined;
};

export default test<Step, State, { ui: typeof page }>({
  id: "annotations",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ comments: [], sending: false, calls: 0, next: 1 }),
  choices: (w): Choice<Step>[] => {
    const { state } = w;

    return [
      step({ op: "write", text: `comment ${state.next}` }, 6),
      step({ op: "write", text: "" }, 1),
      step({ op: "typeAhead", text: `comment ${state.next}` }, 2),
      step({ op: "both", text: `comment ${state.next}` }, 2),
      ...(state.comments.length > 0 && !state.sending
        ? [step({ op: "delete", at: state.next % state.comments.length }, 2)]
        : []),
      // A reload leaves the pretend app's send behind, which isn't the subject
      ...(state.sending
        ? [
            step({ op: "answer", ok: true }, 4),
            step({ op: "answer", ok: false }, 4),
          ]
        : [step({ op: "reload" }, 2)]),
      step({ op: "send" }, 4),
      step({ op: "otherTab" }, 2),
    ];
  },
  act(w, { ui }) {
    const { state } = w;
    const unsent = state.comments.some((comment) => !comment.sent);

    switch (ui.op) {
      case "write":
      case "typeAhead":
      case "both": {
        state.next += 1;

        if (ui.text !== "") {
          state.comments.push({ text: ui.text, sent: false, going: false });
        }

        // The other tab's, with the same words, so either may come first
        if (ui.op === "both") {
          state.comments.push({ text: ui.text, sent: false, going: false });
        }

        break;
      }

      case "delete": {
        state.comments.splice(ui.at, 1);
        break;
      }

      case "send":
      case "otherTab": {
        if (!state.sending && unsent) {
          state.sending = true;
          state.calls += 1;

          for (const comment of state.comments) comment.going = !comment.sent;
        }

        break;
      }

      case "answer": {
        state.sending = false;

        // One written while it was on its way wasn't in the batch
        for (const comment of state.comments) {
          comment.sent ||= ui.ok && comment.going;
          comment.going = false;
        }

        break;
      }
    }

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { state } = w;

    if (snap === undefined) return;

    const texts = state.comments.map((comment) => comment.text);
    const unsent = state.comments.filter((comment) => !comment.sent).length;

    assert(
      snap.texts.join("|") === texts.join("|"),
      "keeps-what-was-typed",
      `[${snap.texts.join(", ")}], not [${texts.join(", ")}]`,
    );
    assert(
      new Set(snap.numbers).size === snap.numbers.length,
      "numbers-are-its-own",
      snap.numbers.join(", "),
    );
    assert(
      snap.calls === state.calls,
      "never-sends-twice",
      `${snap.calls} sends, not ${state.calls}`,
    );
    assert(
      snap.hidden === (state.comments.length === 0),
      "bar-hides-with-none",
      `hidden: ${snap.hidden}`,
    );
    assert(
      state.comments.length === 0 ||
        snap.count ===
          (unsent > 0 ? `${unsent} not sent` : `${state.comments.length} sent`),
      "counts-the-unsent",
      `${snap.count}, with ${unsent} unsent`,
    );
    assert(
      snap.field === null || snap.field === (texts.at(-1) ?? ""),
      "card-shows-it",
      `${snap.field}`,
    );
  },
});

/** Runs in the page. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-annotation-bar.js");
  await import("@timmo001/groundwork-ui/define/gw-annotation-card.js");

  const { annotationSession } =
    await import("@timmo001/groundwork-ui/annotation-session.js");

  const { CommentStore } =
    await import("@timmo001/groundwork-ui/annotation-store.js");

  const database = `tear-${Math.random().toString(36).slice(2)}`;
  let calls = 0;
  let answer: ((result: "sent" | "failed") => void) | undefined;
  let called = () => {};

  const send = () =>
    new Promise<"sent" | "failed">((resolve) => {
      calls += 1;
      answer = resolve;
      called();
    });

  const open = async () => {
    const store = new CommentStore("page", { database });
    const card = document.createElement("gw-annotation-card");
    const bar = document.createElement("gw-annotation-bar");
    const marks = document.createElement("div");

    bar.open = true;
    root.replaceChildren(marks, card, bar);

    const session = annotationSession({
      store,
      card,
      bar,
      send,
      draw: (comments) => {
        marks.replaceChildren(
          ...comments.map((comment) => {
            const mark = document.createElement("gw-annotation-mark");

            mark.number = comment.number;

            return mark;
          }),
        );
      },
      anchor: () => marks,
    });

    await store.ready;
    await session.render();

    return { store, card, bar, session };
  };

  let app = await open();

  const closed = () =>
    new Promise<void>((resolve) => {
      app.card.addEventListener("annotation-close", () => resolve(), {
        once: true,
      });
    });

  const press = (part: string) => {
    const button = app.card.shadowRoot?.querySelector(`[part="${part}"]`);

    if (button instanceof HTMLElement) button.click();
  };

  const snap = async (field: string | null = null) => {
    await app.store.flush();
    await app.session.render();
    await app.bar.updateComplete;

    const shadow = app.bar.shadowRoot;

    document.body.dataset["snap"] = JSON.stringify({
      texts: [...(shadow?.querySelectorAll("[part=text]") ?? [])].map(
        (element) => element.textContent ?? "",
      ),
      count: shadow?.querySelector("[part=count]")?.textContent ?? "",
      hidden: app.bar.checkVisibility() === false,
      calls,
      numbers: app.store.comments.map((comment) => comment.number),
      field,
    });
  };

  // What the card shows of the last comment, as after a reload
  const reopened = async () => {
    const last = app.store.comments.at(-1);

    if (last === undefined) return null;

    await app.session.open(last.id);

    const value = app.card.shadowRoot?.querySelector("textarea")?.value ?? "";
    const done = closed();

    app.card.close();
    await done;

    return value;
  };

  const added = (x = 0) => ({
    target: {
      _tag: "picture-box" as const,
      picture: { name: "a.png", hash: "a", width: 10, height: 10 },
      box: { x, y: 0, width: 0.5, height: 1 },
    },
    where: "Box on a.png",
  });

  const run = async (
    action:
      | { op: "write" | "typeAhead" | "both"; text: string }
      | { op: "delete"; at: number }
      | { op: "answer"; ok: boolean }
      | { op: "reload" | "send" | "otherTab" },
  ) => {
    if (action.op === "typeAhead") {
      // Typed while the card opens, then moved before that's written
      const started = app.session.start({
        ...added(),
        text: action.text.slice(0, 1),
      });

      while (!app.card.open) {
        await new Promise<void>((resolve) => queueMicrotask(resolve));
      }

      const id = app.card.comment?.id ?? "";
      const typed = app.session.type(action.text.slice(1));
      const moved = app.session.move(id, added(0.5).target);

      await Promise.all([started, typed, moved]);

      const done = closed();

      press("save");
      await done;
    } else if (action.op === "both") {
      const other = new CommentStore("page", { database });

      await other.ready;

      const count = app.store.comments.length;

      // Both drafted before either is written, so both want one number
      const mine = app.store.draft({ ...added(), text: action.text });
      const theirs = other.draft({ ...added(), text: action.text });

      await Promise.all([app.store.save(mine), other.save(theirs)]);
      other.close();

      // The other one comes by message
      await new Promise<void>((resolve) => {
        const check = () => {
          if (app.store.comments.length < count + 2) return;

          app.store.removeEventListener("change", check);
          resolve();
        };

        app.store.addEventListener("change", check);
        check();
      });
    } else if (action.op === "write") {
      await app.session.start(added());
      const field = app.card.shadowRoot?.querySelector("textarea");
      const done = closed();

      if (field) {
        field.value = action.text;
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }

      press("save");
      await done;
    } else if (action.op === "delete") {
      const comment = app.store.comments[action.at];

      if (comment !== undefined) {
        await app.session.open(comment.id);

        const done = closed();

        press("delete");
        await done;
      }
    } else if (action.op === "reload") {
      app.session.stop();
      app.store.close();
      app = await open();
      await snap(await reopened());

      return;
    } else if (action.op === "answer") {
      const settled = new Promise<void>((resolve) => {
        const check = () => {
          if (
            app.store.sending ||
            app.store.comments.some((comment) => comment.state === "sending")
          ) {
            return;
          }

          app.store.removeEventListener("change", check);
          resolve();
        };

        app.store.addEventListener("change", check);
      });

      answer?.(action.ok ? "sent" : "failed");
      answer = undefined;
      await settled;
    } else {
      const other =
        action.op === "otherTab"
          ? new CommentStore("page", { database })
          : undefined;

      await other?.ready;

      // Whether one should get through, so there's a call to wait for
      const due =
        !app.store.sending &&
        answer === undefined &&
        app.store.comments.some((comment) => comment.state !== "sent");

      const reached = new Promise<void>((resolve) => {
        called = resolve;
      });

      if (other === undefined) {
        const button = app.bar.shadowRoot?.querySelector("[part=send]");

        // Twice at once
        if (button instanceof HTMLElement) {
          button.click();
          button.click();
        }
      } else if (!due) {
        await other.send(send);
      } else {
        void other.send(send).then(() => {});
      }

      if (due) await reached;

      // The other tab is done with; this one hears of its marks by message
    }

    await snap();
  };

  document.addEventListener("test-step", (event) => {
    if (!(event instanceof CustomEvent)) return;

    event.detail.waits.push(run(event.detail));
  });

  await snap();
}
