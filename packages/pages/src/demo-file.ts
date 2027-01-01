/**
 * The demo file, `docs/demos/<slug>.demo.yml`: what a video shows, step by
 * step, with the captions. No time in it is written by hand: the recorder
 * notes when each step happened. Only `source: web` is built so far.
 *
 * @module
 */
import { Schema } from "effect";

const Viewport = Schema.String.check(Schema.isPattern(/^\d+x\d+$/));

const View = Schema.Struct({
  viewport: Viewport,
  touch: Schema.optionalKey(Schema.Boolean),
  frame: Schema.String,
  label: Schema.optionalKey(Schema.String),
  /** CSS added while recording, such as a phone's height for a demo's box. */
  css: Schema.optionalKey(Schema.String),
  /** Things of the page's own to hide, such as a demo frame's event note. */
  hide: Schema.optionalKey(Schema.Array(Schema.String)),
  before: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        press: Schema.String,
      }),
    ),
  ),
});

export type DemoView = (typeof View)["Type"];

const Step = Schema.Struct({
  id: Schema.String,
  view: Schema.String,
  caption: Schema.String,
  press: Schema.optionalKey(Schema.Array(Schema.String)),
  drag: Schema.optionalKey(
    Schema.Struct({
      on: Schema.String,
      at: Schema.optionalKey(Schema.Tuple([Schema.Number, Schema.Number])),
      by: Schema.Tuple([Schema.Number, Schema.Number]),
    }),
  ),
  /** Keys pressed with no cap shown, such as one that only moves the focus. */
  quietKeys: Schema.optionalKey(Schema.Array(Schema.String)),
  keys: Schema.optionalKey(Schema.Array(Schema.String)),
  highlight: Schema.optionalKey(Schema.String),
  wait: Schema.optionalKey(Schema.String),
  hold: Schema.optionalKey(Schema.Number),
});

export type DemoStep = (typeof Step)["Type"];

const Demo = Schema.Struct({
  title: Schema.String,
  source: Schema.Literal("web"),
  tagline: Schema.String,
  note: Schema.optionalKey(Schema.String),
  end: Schema.Array(Schema.String),
  url: Schema.String,
  theme: Schema.optionalKey(Schema.String),
  mode: Schema.optionalKey(Schema.Literals(["dark", "darker", "light"])),
  views: Schema.Record(Schema.String, View),
  steps: Schema.NonEmptyArray(Step),
});

export type Demo = (typeof Demo)["Type"];

const decode = Schema.decodeUnknownSync(Demo, { onExcessProperty: "error" });

export const parseDemo = (text: string): Demo => {
  const demo = decode(Bun.YAML.parse(text));

  for (const step of demo.steps) {
    if (demo.views[step.view] === undefined) {
      throw new Error(`Step ${step.id} names no view called ${step.view}`);
    }
  }

  return demo;
};
