/**
 * Effect schemas for a comment, which check what comes back out of storage,
 * and what reaches a server. Only this and the store need `effect`.
 *
 * @module
 */
import { Schema } from "effect";
import type { Comment } from "./annotation.js";

const Fraction = Schema.Number.check(
  Schema.isBetween({ minimum: 0, maximum: 1 }),
);

const Size = Schema.Int.check(Schema.isGreaterThan(0));

export const BoxSchema = Schema.Struct({
  x: Fraction,
  y: Fraction,
  width: Fraction,
  height: Fraction,
});

export const PictureSchema = Schema.Struct({
  name: Schema.String,
  hash: Schema.String,
  width: Size,
  height: Size,
});

export const PictureBoxSchema = Schema.TaggedStruct("picture-box", {
  picture: PictureSchema,
  box: BoxSchema,
});

export const TargetSchema = Schema.Union([PictureBoxSchema]);

export const CommentSchema = Schema.Struct({
  id: Schema.String,
  number: Schema.Int,
  target: TargetSchema,
  where: Schema.String,
  text: Schema.String,
  thumbsUp: Schema.Boolean,
  created: Schema.Number,
  updated: Schema.Number,
  state: Schema.Literals(["draft", "sending", "sent", "failed"]),
  batch: Schema.optionalKey(Schema.String),
});

type Assert<T extends true> = T;

type Both<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/** Fails to compile when the schema and the plain type come apart. */
export type SchemaMatches = Assert<Both<typeof CommentSchema.Type, Comment>>;
