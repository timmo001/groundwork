/**
 * The demo file, `docs/demos/<slug>.demo.yml`: what a video shows, step by
 * step, with the captions. No time in it is written by hand but `hold`: the
 * recorder notes when each step happened. `source` says what's recorded: a web
 * page, a terminal, or a recording the project made itself. Every error names
 * the field, and the step or view it's in.
 *
 * @module
 */
import { Schema } from "effect";

const Text = Schema.NonEmptyString;
const Pair = Schema.Tuple([Schema.Finite, Schema.Finite]);
const Name = Text.check(Schema.isPattern(/^[A-Za-z0-9_-]+$/));

const shared = {
  title: Text,
  steps: Schema.NonEmptyArray(Schema.Json),
  tagline: Schema.optionalKey(Text),
  note: Schema.optionalKey(Text),
  end: Schema.optionalKey(
    Schema.NonEmptyArray(Text).check(Schema.isMaxLength(3)),
  ),
  theme: Schema.optionalKey(Text),
  mode: Schema.optionalKey(Schema.Literals(["dark", "darker", "light"])),
  sound: Schema.optionalKey(Text),
  poster: Schema.optionalKey(Text),
  watch: Schema.optionalKey(Schema.Array(Text)),
};

const Web = Schema.Struct({
  ...shared,
  source: Schema.Literal("web"),
  site: Schema.Struct({
    dir: Text,
    build: Schema.optionalKey(Text),
  }),
  url: Schema.optionalKey(Text),
  views: Schema.optionalKey(Schema.Record(Name, Schema.Json)),
});

const Cells = Schema.Int.check(Schema.isGreaterThan(0));

const Terminal = Schema.Struct({
  ...shared,
  source: Schema.Literal("terminal"),
  terminal: Schema.optionalKey(
    Schema.Struct({
      setup: Schema.optionalKey(Text),
      cols: Schema.optionalKey(Cells),
      rows: Schema.optionalKey(Cells),
    }),
  ),
});

const Recording = Schema.Struct({
  ...shared,
  source: Schema.Literal("recording"),
  recording: Schema.Struct({
    make: Schema.optionalKey(Text),
    take: Schema.optionalKey(Text),
  }),
});

const View = Schema.Struct({
  viewport: Text.check(Schema.isPattern(/^[1-9]\d*x[1-9]\d*$/)),
  touch: Schema.optionalKey(Schema.Boolean),
  url: Schema.optionalKey(Text),
  frame: Schema.optionalKey(Text),
  css: Schema.optionalKey(Text),
  hide: Schema.optionalKey(Schema.Array(Text)),
  label: Schema.optionalKey(Text),
  before: Schema.optionalKey(Schema.Array(Schema.Json)),
});

const stepFields = {
  id: Name,
  do: Schema.Array(Schema.Json),
  caption: Schema.optionalKey(Text),
  hold: Schema.optionalKey(
    Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0)),
  ),
};

const Step = Schema.Struct({
  ...stepFields,
  view: Schema.optionalKey(Text),
  highlight: Schema.optionalKey(Text),
});

const TerminalStep = Schema.Struct(stepFields);

const RecordingStep = Schema.Struct({
  id: Name,
  caption: stepFields.caption,
  hold: stepFields.hold,
});

const Run = Schema.Struct({
  run: Text,
  until: Schema.optionalKey(Text),
  fails: Schema.optionalKey(Schema.Boolean),
});

const actions = {
  press: Text,
  go: Text,
  wait: Text,
  type: Schema.Struct({ in: Text, text: Text }),
  keys: Schema.Union([
    Schema.NonEmptyArray(Text),
    Schema.Struct({
      press: Schema.NonEmptyArray(Text),
      show: Schema.optionalKey(Schema.Boolean),
    }),
  ]),
  drag: Schema.Struct({
    on: Text,
    by: Pair,
    from: Schema.optionalKey(Pair),
  }),
  scroll: Schema.Struct({
    on: Schema.optionalKey(Text),
    by: Schema.Union([Schema.Finite, Pair]),
  }),
} as const;

export type Action =
  | { readonly kind: "press" | "wait"; readonly target: string }
  | { readonly kind: "go"; readonly address: string }
  | { readonly kind: "type"; readonly target: string; readonly text: string }
  | {
      readonly kind: "keys";
      readonly keys: readonly string[];
      readonly show: boolean;
    }
  | {
      readonly kind: "drag";
      readonly target: string;
      readonly by: readonly [number, number];
      readonly from: readonly [number, number];
    }
  | {
      readonly kind: "scroll";
      readonly target?: string;
      readonly by: readonly [number, number];
    };

export interface DemoView {
  readonly viewport: { readonly width: number; readonly height: number };
  readonly touch: boolean;
  readonly url?: string;
  readonly frame?: string;
  readonly css?: string;
  readonly hide: readonly string[];
  readonly label?: string;
  readonly before: readonly Action[];
}

/** A key as its cap names it, and as termctrl takes it. */
export interface TerminalKey {
  readonly key: string;
  readonly input: string;
}

export type TerminalAction =
  | {
      readonly kind: "run";
      readonly command: string;
      /** Text that says a program that stays open is ready. */
      readonly until?: string;
      readonly fails: boolean;
    }
  | { readonly kind: "type" | "wait"; readonly text: string }
  | {
      readonly kind: "keys";
      readonly keys: readonly TerminalKey[];
      readonly show: boolean;
    };

export interface RecordingStep {
  readonly id: string;
  /** Its own, or the last one said. */
  readonly caption?: string;
  readonly hold: number;
}

export interface DemoStep extends RecordingStep {
  readonly view: string;
  readonly do: readonly Action[];
  readonly highlight?: string;
}

export interface TerminalStep extends RecordingStep {
  readonly do: readonly TerminalAction[];
}

interface Shared {
  readonly title: string;
  readonly tagline?: string;
  readonly note?: string;
  readonly end: readonly string[];
  readonly theme: string;
  readonly mode: "dark" | "darker" | "light";
  readonly sound?: string;
  /** The id of the step whose end is the poster. */
  readonly poster: string;
  readonly watch: readonly string[];
}

export interface WebDemo extends Shared {
  readonly source: "web";
  readonly url: string;
  readonly site: { readonly dir: string; readonly build?: string };
  readonly views: Readonly<Record<string, DemoView>>;
  readonly steps: readonly DemoStep[];
}

export interface TerminalDemo extends Shared {
  readonly source: "terminal";
  readonly terminal: {
    readonly setup?: string;
    readonly cols: number;
    readonly rows: number;
  };
  readonly steps: readonly TerminalStep[];
}

export interface RecordingDemo extends Shared {
  readonly source: "recording";
  /** A script that records, or a folder that already holds a recording. */
  readonly recording: { readonly make: string } | { readonly take: string };
  /** `hold` rests on the step's last picture, and is 0 unless said. */
  readonly steps: readonly RecordingStep[];
}

export type Demo = WebDemo | TerminalDemo | RecordingDemo;

export const decoder = <T>(
  schema: Schema.ConstraintDecoder<T>,
): ((value: Schema.Json, where: string) => T) => {
  const decode = Schema.decodeUnknownSync(schema, {
    onExcessProperty: "error",
    errors: "all",
  });

  return (value, where) => {
    try {
      return decode(value);
    } catch (error) {
      const said = error instanceof Error ? error.message : String(error);

      throw new Error(`${where === "" ? "The demo file" : where}: ${said}`, {
        cause: error,
      });
    }
  };
};

const webOf = decoder(Web);
const terminalOf = decoder(Terminal);
const recordingOf = decoder(Recording);
const recordingStepOf = decoder(RecordingStep);
const viewOf = decoder(View);
const stepOf = decoder(Step);
const terminalStepOf = decoder(TerminalStep);
const runOf = decoder(Run);

const isRecord = Schema.is(Schema.Record(Schema.String, Schema.Json));
const hasId = Schema.is(Schema.Struct({ id: Schema.String }));
const hasSource = Schema.is(Schema.Struct({ source: Schema.Json }));

/** Refuses another source's fields by name. */
const refuse = (
  value: Schema.Json,
  fields: readonly string[],
  where: string,
  source: Demo["source"],
) => {
  for (const field of fields) {
    if (isRecord(value) && Object.hasOwn(value, field)) {
      throw new Error(`${where}${field}: that's only for a ${source} demo`);
    }
  }
};

const isPair = Schema.is(Pair);
const decodeJson = Schema.decodeUnknownSync(Schema.Json);

const parseAction = (value: Schema.Json, where: string): Action => {
  const entries = isRecord(value) ? Object.entries(value) : [];

  const [entry, second] = entries;
  const known = Object.keys(actions).join(", ");

  if (entry === undefined || second !== undefined) {
    throw new Error(
      `${where}: an action is one of ${known}, alone, such as "- press: <target>"`,
    );
  }

  const [kind, body] = entry;
  const at = `${where}, ${kind}`;

  switch (kind) {
    case "press":
    case "wait":
      return { kind, target: decoder(actions.press)(body, at) };
    case "go":
      return { kind, address: decoder(actions.go)(body, at) };
    case "type": {
      const type = decoder(actions.type)(body, at);

      return { kind, target: type.in, text: type.text };
    }

    case "keys": {
      const keys = decoder(actions.keys)(body, at);

      return "press" in keys
        ? { kind, keys: keys.press, show: keys.show ?? true }
        : { kind, keys, show: true };
    }

    case "drag": {
      const drag = decoder(actions.drag)(body, at);

      return {
        kind,
        target: drag.on,
        by: drag.by,
        from: drag.from ?? [0.5, 0.5],
      };
    }

    case "scroll": {
      const scroll = decoder(actions.scroll)(body, at);

      const by: readonly [number, number] = isPair(scroll.by)
        ? scroll.by
        : [0, scroll.by];

      return scroll.on === undefined
        ? { kind, by }
        : { kind, target: scroll.on, by };
    }

    default:
      throw new Error(
        `${where}: unknown action "${kind}"; the actions are ${known}`,
      );
  }
};

/** The names keys go by in a demo file, which are a browser's, for termctrl. */
const terminalKeys = new Map([
  ["ArrowUp", "up"],
  ["ArrowDown", "down"],
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
  ["Enter", "enter"],
  ["Escape", "escape"],
  ["Tab", "tab"],
  ["Shift+Tab", "shift-tab"],
  ["Backspace", "backspace"],
  ["Delete", "delete"],
  ["Home", "home"],
  ["End", "end"],
  ["PageUp", "page-up"],
  ["PageDown", "page-down"],
  ["Space", "text: "],
]);

const terminalKey = (key: string, where: string): TerminalKey => {
  const control = /^Control\+([a-z])$/i.exec(key)?.[1];

  const input =
    terminalKeys.get(key) ??
    (control === undefined ? undefined : `ctrl-${control.toLowerCase()}`) ??
    // One character, even one written as two code units.
    (Array.from(key).length === 1 ? `text:${key}` : undefined);

  if (input === undefined) {
    throw new Error(
      `${where}: a terminal can't be sent "${key}"; use a single character, Control+<letter> or one of ${[...terminalKeys.keys()].join(", ")}`,
    );
  }

  return { key, input };
};

const parseTerminalAction = (
  value: Schema.Json,
  where: string,
): TerminalAction => {
  const known = "run, type, keys, wait";

  if (isRecord(value) && Object.hasOwn(value, "run")) {
    const { run, until, fails } = runOf(value, `${where}, run`);

    const action = {
      kind: "run",
      command: run,
      fails: fails ?? false,
    } as const;

    return until === undefined ? action : { ...action, until };
  }

  const entries = isRecord(value) ? Object.entries(value) : [];
  const [entry, second] = entries;

  if (entry === undefined || second !== undefined) {
    throw new Error(
      `${where}: an action is one of ${known}, alone, such as "- run: <command>"`,
    );
  }

  const [kind, body] = entry;
  const at = `${where}, ${kind}`;

  switch (kind) {
    case "type":
    case "wait":
      return { kind, text: decoder(Text)(body, at) };

    case "keys": {
      const keys = decoder(actions.keys)(body, at);

      const [press, show] =
        "press" in keys ? [keys.press, keys.show ?? true] : [keys, true];

      return { kind, keys: press.map((key) => terminalKey(key, at)), show };
    }

    case "press":
    case "go":
    case "drag":
    case "scroll":
      throw new Error(`${at}: that's only for a web demo`);

    default:
      throw new Error(
        `${where}: unknown action "${kind}"; the actions are ${known}`,
      );
  }
};

const parseView = (value: Schema.Json, name: string): DemoView => {
  const where = `view "${name}"`;
  const { viewport, before, touch, hide, ...rest } = viewOf(value, where);
  const [width = 0, height = 0] = viewport.split("x").map(Number);

  return {
    ...rest,
    viewport: { width, height },
    touch: touch ?? false,
    hide: hide ?? [],
    before: (before ?? []).map((action, index) =>
      parseAction(action, `${where}, before ${index + 1}`),
    ),
  };
};

export const stepName = (value: Schema.Json, index: number) =>
  hasId(value) ? `step "${value.id}"` : `step ${index + 1}`;

/** Refuses a second step with an id, since markers and cards are named by it. */
const once = (
  steps: readonly { readonly id: string }[],
  id: string,
  where: string,
) => {
  if (steps.some((each) => each.id === id)) {
    throw new Error(`${where}: id: another step has this id`);
  }
};

/** A step's hold, and its caption or else the one said before it. */
const timed = (
  caption: string | undefined,
  hold: number | undefined,
  before: { readonly caption?: string } | undefined,
  where: string,
  rest = 1,
) => {
  // YAML's block styles end with a break, which is still one line.
  if (caption !== undefined && /[\r\n]/.test(caption.trim())) {
    throw new Error(`${where}: caption: keep it to one line`);
  }

  const said = caption ?? before?.caption;
  const held = { hold: hold ?? rest };

  return said === undefined ? held : { ...held, caption: said };
};

const whole = (
  steps: readonly { readonly id: string }[],
  poster: string | undefined,
) => {
  const chosen = poster ?? steps[0]?.id ?? "";

  if (!steps.some((step) => step.id === chosen)) {
    throw new Error(`poster: there's no step called "${chosen}"`);
  }

  return chosen;
};

const defaults = (file: {
  readonly end?: readonly string[];
  readonly theme?: string;
  readonly mode?: "dark" | "darker" | "light";
  readonly watch?: readonly string[];
}) => ({
  end: file.end ?? [],
  theme: file.theme ?? "base",
  mode: file.mode ?? "dark",
  watch: file.watch ?? [],
});

const parseTerminal = (raw: Schema.Json): TerminalDemo => {
  refuse(raw, ["site", "url", "views"], "", "web");
  refuse(raw, ["recording"], "", "recording");

  const file = terminalOf(raw, "");
  const steps: TerminalStep[] = [];

  for (const [index, value] of file.steps.entries()) {
    const where = stepName(value, index);

    refuse(value, ["view", "highlight"], `${where}: `, "web");

    const { do: list, caption, hold, ...rest } = terminalStepOf(value, where);

    once(steps, rest.id, where);
    steps.push({
      ...rest,
      ...timed(caption, hold, steps.at(-1), where),
      do: list.map((action, at) =>
        parseTerminalAction(action, `${where}, do ${at + 1}`),
      ),
    });
  }

  return {
    ...file,
    ...defaults(file),
    terminal: { cols: 92, rows: 22, ...file.terminal },
    steps,
    poster: whole(steps, file.poster),
  };
};

const parseWeb = (raw: Schema.Json): WebDemo => {
  refuse(raw, ["terminal"], "", "terminal");
  refuse(raw, ["recording"], "", "recording");

  const file = webOf(raw, "");

  const views = Object.fromEntries(
    Object.entries(file.views ?? { wide: { viewport: "1280x800" } }).map(
      ([name, view]) => [name, parseView(view, name)],
    ),
  );

  const [first] = Object.keys(views);

  if (first === undefined) throw new Error("views: name at least one view");

  const steps: DemoStep[] = [];

  for (const [index, value] of file.steps.entries()) {
    const where = stepName(value, index);
    const { do: list, view, caption, hold, ...rest } = stepOf(value, where);
    const before = steps.at(-1);
    const shown = view ?? before?.view ?? first;

    if (views[shown] === undefined) {
      throw new Error(`${where}: view: there's no view called "${shown}"`);
    }

    once(steps, rest.id, where);
    steps.push({
      ...rest,
      ...timed(caption, hold, before, where),
      view: shown,
      do: list.map((action, at) =>
        parseAction(action, `${where}, do ${at + 1}`),
      ),
    });
  }

  return {
    ...file,
    ...defaults(file),
    url: file.url ?? "/",
    views,
    steps,
    poster: whole(steps, file.poster),
  };
};

const parseRecording = (raw: Schema.Json): RecordingDemo => {
  refuse(raw, ["site", "url", "views"], "", "web");
  refuse(raw, ["terminal"], "", "terminal");

  const file = recordingOf(raw, "");
  const { make, take } = file.recording;
  const one = "recording: give it exactly one of make, a script, or take";

  if (make !== undefined && take !== undefined) {
    throw new Error(`${one}, a folder; not both`);
  }

  const recording =
    make !== undefined ? { make } : take !== undefined ? { take } : undefined;

  if (recording === undefined) throw new Error(`${one}, a folder`);

  const steps: RecordingStep[] = [];

  for (const [index, value] of file.steps.entries()) {
    const where = stepName(value, index);

    const extra = Object.keys(isRecord(value) ? value : {}).find(
      (field) => !Object.hasOwn(RecordingStep.fields, field),
    );

    if (extra !== undefined) {
      throw new Error(
        `${where}: ${extra}: a recording demo's step only has id, caption and hold, since what happens is already in the footage and when it happens in marks.json`,
      );
    }

    const { caption, hold, ...rest } = recordingStepOf(value, where);

    once(steps, rest.id, where);
    steps.push({
      ...rest,
      ...timed(caption, hold, steps.at(-1), where, 0),
    });
  }

  return {
    ...file,
    ...defaults(file),
    recording,
    steps,
    poster: whole(steps, file.poster),
  };
};

export const parseDemo = (text: string): Demo => {
  const raw = decodeJson(Bun.YAML.parse(text));
  const source = hasSource(raw) ? raw.source : "web";

  if (source === "terminal") return parseTerminal(raw);

  if (source === "recording") return parseRecording(raw);

  if (source !== "web") {
    throw new Error(
      `source: ${JSON.stringify(source)} isn't there; it's "web", "terminal" or "recording"`,
    );
  }

  return parseWeb(raw);
};
