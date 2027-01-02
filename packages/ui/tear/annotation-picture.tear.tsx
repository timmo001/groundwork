/**
 * A tear model test for the words `gw-annotation-picture` shows in Chromium:
 * comments come and go, some still being written, the picture is made wide and
 * narrow, and words are pressed. Wide, they're a column with each level with
 * its number on the picture; narrow, a list under it; with none, the picture
 * has its full width; room is never made while the first one is written; and
 * pressing words opens that comment. `mise run test:browser` runs it.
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
  | { readonly op: "press"; readonly at: number };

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
  observe: (tab) => tab.evaluate(() => document.body.dataset["snap"] ?? "null"),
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
                ]
              : []),
          ]),
      step({ op: "width", width: 800 }),
      step({ op: "width", width: 400 }),
    ];
  },
  act(w, { ui: action }) {
    const state = w.state;

    if (action.op === "add") {
      state.numbers.push((state.numbers.at(-1) ?? 0) + 1);
      state.writing = action.writing;
    } else if (action.op === "done") {
      state.writing = false;
    } else if (action.op === "remove") {
      state.numbers.pop();
    } else if (action.op === "press") {
      state.opened = state.numbers[action.at] ?? null;
    }

    const resized = action.op === "width" && state.wide !== action.width > 600;

    if (action.op === "width") state.wide = action.width > 600;

    // Room waits for what's being written, though not for a resize
    if (!state.wide) state.room = false;
    else if (resized || !state.writing) state.room = state.numbers.length > 0;

    w.hosts.ui.send(action);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const { numbers, wide, room, opened } = w.state;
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
        snap.words.every(
          (word) => word.level !== null && Math.abs(word.level) <= 3,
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
      snap.stops === numbers.length - shown.length,
      "one-stop-for-each-comment",
      said,
    );
    assert(snap.opened === opened, "words-open-their-comment", said);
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
  let opened: number | null = null;

  picture.addEventListener("annotation-open", (event) => {
    if (event instanceof CustomEvent) opened = Number(event.detail.id);
  });

  const draw = () => {
    const shown = picture.picture;

    if (shown === undefined) return;

    picture.comments = numbers.map((number) => ({
      id: String(number),
      number,
      // Well apart, so each entry can be level with its own
      target: {
        _tag: "picture-box" as const,
        picture: shown,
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
          .find((each) => "number" in each && each.number === number)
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
      stops: marks.filter((each) => each.shadowRoot?.querySelector("button"))
        .length,
      opened,
    });
  };

  const run = async (action: Act) => {
    if (action.op === "add") {
      const number = (numbers.at(-1) ?? 0) + 1;

      numbers.push(number);
      picture.editing = action.writing ? String(number) : "";
      draw();
    } else if (action.op === "done") {
      picture.editing = "";
    } else if (action.op === "remove") {
      numbers.pop();
      draw();
    } else if (action.op === "width") {
      box.style.width = `${action.width}px`;
      // The resize observer waits a frame, which tear holds
      window.dispatchEvent(new Event("resize"));
    } else {
      [...(picture.shadowRoot?.querySelectorAll("ol button") ?? [])]
        .find(
          (button) =>
            button.querySelector("gw-annotation-mark")?.number ===
            numbers[action.at],
        )
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }

    await picture.updateComplete;
    // The marks draw themselves a moment later
    await Promise.all(
      [
        ...(picture.shadowRoot?.querySelectorAll("gw-annotation-mark") ?? []),
      ].map((mark) => mark.updateComplete),
    );
    window.dispatchEvent(new Event("resize"));
    snap();
  };

  document.addEventListener("test-step", (event) => {
    if (event instanceof CustomEvent)
      event.detail.waits.push(run(event.detail));
  });
}
