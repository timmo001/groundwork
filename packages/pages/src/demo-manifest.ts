/**
 * The shape of `docs/demos/manifest.json`, which `groundwork-pages demo`
 * writes and a page reads. Each demo holds the props of docs-kit's
 * `<DemoVideo>` under their own names, and `<DemoVideo demo="slug" />` reads
 * them from here. This module needs only Effect, so a docs site can import it.
 *
 * @module
 */
import { Schema } from "effect";

export const DemoEntry = Schema.Struct({
  /** The clip's address. */
  src: Schema.String,
  poster: Schema.String,
  /** The WebVTT captions' address. */
  captions: Schema.String,
  width: Schema.Int,
  height: Schema.Int,
  title: Schema.String,
  /** Set when the files are served from another address than the page. */
  crossorigin: Schema.optionalKey(
    Schema.Literals(["anonymous", "use-credentials"]),
  ),
  /** The captions as a Markdown list. */
  transcript: Schema.String,
  /** The clip's length, in seconds. */
  length: Schema.Finite,
  /** The clip's size, in bytes. */
  size: Schema.Int,
  /** When it was made, as an ISO 8601 time. */
  made: Schema.String,
  /** What it was made from, to tell when it's out of date. */
  hash: Schema.Struct({
    demo: Schema.String,
    sound: Schema.optionalKey(Schema.String),
    setup: Schema.optionalKey(Schema.String),
    watch: Schema.optionalKey(Schema.String),
  }),
});

export type DemoEntry = (typeof DemoEntry)["Type"];

export const DemoManifest = Schema.Struct({
  demos: Schema.Record(Schema.String, DemoEntry),
});

export type DemoManifest = (typeof DemoManifest)["Type"];

export const decodeDemoManifest = Schema.decodeUnknownSync(DemoManifest);
