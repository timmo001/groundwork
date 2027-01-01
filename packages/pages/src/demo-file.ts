/**
 * The demo file, `docs/demos/<slug>.demo.yml`: what a video shows, step by
 * step, with the captions. No time in it is written by hand but `hold`: the
 * recorder notes when each step happened. Only `source: web` is built so far.
 * Every error names the field, and the step or view it's in.
 *
 * @module
 */
import { Schema } from "effect";

const Text = Schema.NonEmptyString;
const Pair = Schema.Tuple([Schema.Finite, Schema.Finite]);
const Name = Text.check(Schema.isPattern(/^[A-Za-z0-9_-]+$/));

const Outer = Schema.Struct({
  title: Text,
  source: Schema.Literal("web"),
  steps: Schema.NonEmptyArray(Schema.Json),
  site: Schema.Struct({
    dir: Text,
    build: Schema.optionalKey(Text),
  }),
  tagline: Schema.optionalKey(Text),
  note: Schema.optionalKey(Text),
  end: Schema.optionalKey(
    Schema.NonEmptyArray(Text).check(Schema.isMaxLength(3)),
  ),
  url: Schema.optionalKey(Text),
  theme: Schema.optionalKey(Text),
  mode: Schema.optionalKey(Schema.Literals(["dark", "darker", "light"])),
  views: Schema.optionalKey(Schema.Record(Name, Schema.Json)),
  sound: Schema.optionalKey(Text),
  poster: Schema.optionalKey(Text),
  watch: Schema.optionalKey(Schema.Array(Text)),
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

const Step = Schema.Struct({
  id: Name,
  do: Schema.Array(Schema.Json),
  view: Schema.optionalKey(Text),
  caption: Schema.optionalKey(Text),
  highlight: Schema.optionalKey(Text),
  hold: Schema.optionalKey(
    Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0)),
  ),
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

export interface DemoStep {
  readonly id: string;
  readonly view: string;
  /** Its own, or the last one said. */
  readonly caption?: string;
  readonly do: readonly Action[];
  readonly highlight?: string;
  readonly hold: number;
}

export interface Demo {
  readonly title: string;
  readonly tagline?: string;
  readonly note?: string;
  readonly end: readonly string[];
  readonly url: string;
  readonly theme: string;
  readonly mode: "dark" | "darker" | "light";
  readonly site: { readonly dir: string; readonly build?: string };
  readonly views: Readonly<Record<string, DemoView>>;
  readonly steps: readonly DemoStep[];
  readonly sound?: string;
  /** The id of the step whose end is the poster. */
  readonly poster: string;
  readonly watch: readonly string[];
}

const decoder = <T>(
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

const outer = decoder(Outer);
const viewOf = decoder(View);
const stepOf = decoder(Step);

const isRecord = Schema.is(Schema.Record(Schema.String, Schema.Json));
const hasId = Schema.is(Schema.Struct({ id: Schema.String }));
const hasSource = Schema.is(Schema.Struct({ source: Schema.Json }));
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

const stepName = (value: Schema.Json, index: number) =>
  hasId(value) ? `step "${value.id}"` : `step ${index + 1}`;

export const parseDemo = (text: string): Demo => {
  const raw = decodeJson(Bun.YAML.parse(text));

  if (hasSource(raw) && raw.source !== "web") {
    throw new Error(
      `source: ${JSON.stringify(raw.source)} isn't there yet; only "web" is`,
    );
  }

  const file = outer(raw, "");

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
    const said = caption ?? before?.caption;

    if (views[shown] === undefined) {
      throw new Error(`${where}: view: there's no view called "${shown}"`);
    }

    if (steps.some((each) => each.id === rest.id)) {
      throw new Error(`${where}: id: another step has this id`);
    }

    const parsed = {
      ...rest,
      view: shown,
      hold: hold ?? 1,
      do: list.map((action, at) =>
        parseAction(action, `${where}, do ${at + 1}`),
      ),
    };

    steps.push(said === undefined ? parsed : { ...parsed, caption: said });
  }

  const poster = file.poster ?? steps[0]?.id ?? "";

  if (!steps.some((step) => step.id === poster)) {
    throw new Error(`poster: there's no step called "${poster}"`);
  }

  const { views: _, steps: __, end, url, theme, mode, watch, ...rest } = file;

  return {
    ...rest,
    end: end ?? [],
    url: url ?? "/",
    theme: theme ?? "base",
    mode: mode ?? "dark",
    views,
    steps,
    poster,
    watch: watch ?? [],
  };
};
