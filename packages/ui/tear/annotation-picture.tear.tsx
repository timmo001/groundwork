/**
 * A tear model test for the words `gw-annotation-picture` shows in Chromium:
 * comments come and go, some still being written, some no longer placed on the
 * picture, which is made wide and narrow, and words are pressed and moved with
 * the arrows. Wide, they're a column with each placed one level with its number
 * on the picture; narrow, a list under it; with none, the picture has its full
 * width; room is never made while the first one is written; pressing words
 * opens that comment; and the arrows never move an unplaced one onto the
 * picture. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "add"; readonly writing: boolean }
  | { readonly op: "done" }
  | { readonly op: "remove" }
  | { readonly op: "width"; readonly width: number }
  | { readonly op: "press"; readonly at: number }
  | { readonly op: "lose"; readonly at: number }
  | { readonly op: "arrow"; readonly at: number };

interface Snap {
  readonly host: number;
  readonly image: number;
  readonly mode: string;
  /** What shows, top to bottom. */
  readonly words: readonly {
    readonly number: number;
    /** From its badge's middle to its mark's, or `null` with no mark. */
    readonly level: number | null;
    readonly below: boolean;
    readonly beside: boolean;
    readonly text: string;
  }[];
  /** Marks that are still a stop for the keyboard. */
  readonly stops: number;
  readonly opened: number | null;
  /** The comment the last action moved. */
  readonly moved: number | null;
}

interface State {
  /** The numbers of the comments there are. */
  numbers: number[];
  wide: boolean;
  /** Whether the last one is still being written. */
  writing: boolean;
  /** Whether the picture has made room beside it. */
  room: boolean;
  opened: number | null;
  /** The numbers of those that couldn't be placed. */
  lost: number[];
  moved: number | null;
}

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

// As many as fit with each level with its own box
const most = 3;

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
  // Read as tear looks, after the frames it advanced
  observe: (tab) =>
    tab.evaluate(() => {
      document.dispatchEvent(new Event("test-snap"));

      return document.body.dataset["snap"] ?? "null";
    }),
});

const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  if (json === null) return undefined;

  const snap: Snap | null = JSON.parse(json);

  return snap ?? undefined;
};

export default test<Step, State, { ui: typeof page }>({
  id: "annotation-picture",
  maxSteps: 12,
  hosts: { ui: page },
  state: () => ({
    numbers: [],
    wide: true,
    writing: false,
    room: false,
    opened: null,
    lost: [],
    moved: null,
  }),
  choices: (w): Choice<Step>[] => {
    const { numbers, writing } = w.state;

    return [
      ...(writing
        ? [step({ op: "done" }, 3)]
        : [
            ...(numbers.length < most
              ? [
                  step({ op: "add", writing: false }, 2),
                  step({ op: "add", writing: true }),
                ]
              : []),
            ...(numbers.length > 0
              ? [
                  step({ op: "remove" }),
                  ...numbers.map((_, at) => step({ op: "press", at })),
                  ...numbers.map((_, at) => step({ op: "lose", at })),
                  ...numbers.map((_, at) => step({ op: "arrow", at })),
                ]
              : []),
          ]),
      step({ op: "width", width: 800 }),
      step({ op: "width", width: 400 }),
    ];
  },
  act(w, { ui: action }) {
    const state = w.state;

    state.moved = null;

    if (action.op === "add") {
      state.numbers.push((state.numbers.at(-1) ?? 0) + 1);
      state.writing = action.writing;
    } else if (action.op === "done") {
      state.writing = false;
    } else if (action.op === "remove") {
      const gone = state.numbers.pop();

      state.lost = state.lost.filter((number) => number !== gone);
    } else if (action.op === "lose") {
      const number = state.numbers[action.at];

      if (number !== undefined && !state.lost.includes(number)) {
        state.lost.push(number);
      }
    } else if (action.op === "arrow") {
      const number = state.numbers[action.at];

      state.moved =
        number === undefined || state.lost.includes(number) ? null : number;
    } else if (action.op === "press") {
      state.opened = state.numbers[action.at] ?? null;
    }

    const resized = action.op === "width" && state.wide !== action.width > 600;

    if (action.op === "width") state.wide = action.width > 600;

    // Room waits for what's being written, though not for a resize
    if (!state.wide) state.room = false;
    else if (resized || !state.writing) state.room = state.numbers.length > 0;

    w.hosts.ui.send(action);
    // A frame for the resize observer's, which waits one to lay out again
    w.env.advance(100);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const { numbers, wide, room, opened, lost, moved } = w.state;
    const said = JSON.stringify(snap);

    if (wide && room) {
      assert(snap.mode === "beside", "a-column-when-wide", said);
      assert(snap.image < snap.host - 200, "the-picture-makes-room", said);
      assert(
        snap.words.every((word) => word.beside),
        "words-beside-the-picture",
        said,
      );
      assert(
        snap.words.every((word) =>
          lost.includes(word.number)
            ? word.level === null
            : word.level !== null && Math.abs(word.level) <= 3,
        ),
        "words-level-with-their-boxes",
        said,
      );
    } else {
      assert(
        Math.abs(snap.image - snap.host) < 1,
        "the-picture-has-its-full-width",
        said,
      );
    }

    if (!wide) {
      assert(
        snap.words.every((word) => word.below),
        "a-list-under-a-narrow-picture",
        said,
      );
      assert(
        snap.words.every((word, index) => word.number === numbers[index]),
        "the-list-in-number-order",
        said,
      );
    }

    const shown = !wide || room ? numbers : [];

    assert(
      snap.words.length === shown.length &&
        snap.words.every(
          (word) =>
            shown.includes(word.number) && word.text === `Note ${word.number}`,
        ),
      "every-comment-says-its-words",
      said,
    );
    assert(
      snap.stops ===
        (shown.length > 0
          ? 0
          : numbers.filter((number) => !lost.includes(number)).length),
      "one-stop-for-each-comment",
      said,
    );
    assert(snap.opened === opened, "words-open-their-comment", said);
    assert(snap.moved === moved, "only-a-placed-comment-moves", said);
  },
});

/** Runs in the page: one picture. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-annotation-picture.js");

  const box = document.createElement("div");
  const picture = document.createElement("gw-annotation-picture");
  const image = document.createElement("img");

  box.style.width = "800px";
  image.style.width = "100%";
  image.alt = "Picture";
  picture.append(image);
  box.append(picture);
  root.append(box);

  await new Promise((resolve) => {
    picture.addEventListener("annotation-load", resolve, { once: true });
    image.src = `data:image/svg+xml,${encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='240'><rect width='400' height='240' fill='#eee'/></svg>",
    )}`;
  });

  const numbers: number[] = [];
  const lost = new Set<number>();
  let opened: number | null = null;
  let moved: number | null = null;

  picture.addEventListener("annotation-box", (event) => {
    if (event instanceof CustomEvent) moved = Number(event.detail.id);
  });

  picture.addEventListener("annotation-open", (event) => {
    if (event instanceof CustomEvent) opened = Number(event.detail.id);
  });

  const draw = () => {
    const shown = picture.picture;

    if (shown === undefined) return;

    picture.unplaced = new Set([...lost].map(String));
    picture.comments = numbers.map((number) => ({
      id: String(number),
      number,
      // Well apart, so each entry can be level with its own
      target: {
        _tag: "picture-box" as const,
        picture: lost.has(number)
          ? { ...shown, name: "Before", hash: "sha256:before" }
          : shown,
        box: {
          x: 0.1,
          y: 0.1 + ((number - 1) % 3) * 0.32,
          width: 0.5,
          height: 0.18,
        },
      },
      where: "Box",
      text: `Note ${number}`,
      thumbsUp: false,
      created: number,
      updated: number,
      state: "draft" as const,
    }));
  };

  const snap = () => {
    const shadow = picture.shadowRoot;

    if (!shadow) return;

    const list = shadow.querySelector("ol");
    const drawn = image.getBoundingClientRect();
    const marks = [...shadow.querySelectorAll("gw-annotation-mark.mark")];

    const words = [...(list?.querySelectorAll("button") ?? [])].flatMap(
      (button) => {
        if (button.getClientRects().length === 0) return [];

        const badge = button.querySelector("gw-annotation-mark");
        const number = badge?.number ?? 0;
        const own = badge?.getBoundingClientRect();

        const mark = marks
          .find(
            (each) =>
              each.checkVisibility() &&
              "number" in each &&
              each.number === number,
          )
          ?.getBoundingClientRect();

        const rect = button.getBoundingClientRect();

        return {
          number,
          level:
            own && mark
              ? own.top + own.height / 2 - (mark.top + mark.height / 2)
              : null,
          below: rect.top >= drawn.bottom,
          beside: rect.left >= drawn.right,
          text: button.querySelector(".text")?.textContent ?? "",
        };
      },
    );

    document.body.dataset["snap"] = JSON.stringify({
      host: picture.getBoundingClientRect().width,
      image: drawn.width,
      mode: list?.dataset["mode"] ?? "",
      words,
      stops: marks.filter(
        (each) =>
          each.checkVisibility() && each.shadowRoot?.querySelector("button"),
      ).length,
      opened,
      moved,
    });
  };

  const wordsOf = (at: number) =>
    [...(picture.shadowRoot?.querySelectorAll("ol button") ?? [])].find(
      (button) =>
        button.getClientRects().length > 0 &&
        button.querySelector("gw-annotation-mark")?.number === numbers[at],
    );

  const run = async (action: Act) => {
    moved = null;

    if (action.op === "add") {
      const number = (numbers.at(-1) ?? 0) + 1;

      numbers.push(number);
      picture.editing = action.writing ? String(number) : "";
      draw();
    } else if (action.op === "done") {
      picture.editing = "";
    } else if (action.op === "remove") {
      const gone = numbers.pop();

      if (gone !== undefined) lost.delete(gone);

      draw();
    } else if (action.op === "width") {
      box.style.width = `${action.width}px`;
    } else if (action.op === "lose") {
      const number = numbers[action.at];

      if (number !== undefined) lost.add(number);

      draw();
    } else if (action.op === "arrow") {
      // Back where they were, whatever an arrow before did
      draw();
      await picture.updateComplete;

      const stop =
        wordsOf(action.at) ??
        [...(picture.shadowRoot?.querySelectorAll(".mark") ?? [])].find(
          (mark) => "number" in mark && mark.number === numbers[action.at],
        );

      stop?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          composed: true,
        }),
      );
    } else {
      wordsOf(action.at)?.dispatchEvent(
        new MouseEvent("click", { bubbles: true }),
      );
    }

    await picture.updateComplete;
    // The marks draw themselves a moment later
    await Promise.all(
      [
        ...(picture.shadowRoot?.querySelectorAll("gw-annotation-mark") ?? []),
      ].map((mark) => mark.updateComplete),
    );
  };

  document.addEventListener("test-snap", snap);
  document.addEventListener("test-step", (event) => {
    if (event instanceof CustomEvent)
      event.detail.waits.push(run(event.detail));
  });
}
