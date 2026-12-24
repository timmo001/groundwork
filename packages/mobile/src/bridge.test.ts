/**
 * Tests the bridge's wire format and that its Android colors stay in step
 * with the roles the tokens' `androidTheme` reads.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { androidColorRoles } from "@timmo001/groundwork-tokens/runtime";
import { Schema } from "effect";

import {
  AndroidSchemeColors,
  decodeIncomingText,
  ShellShare,
} from "./bridge.ts";

test("reads a share with and without files, and a file of unknown size", () => {
  const decode = Schema.decodeUnknownSync(ShellShare);

  const file = {
    id: "0f",
    name: "a.png",
    type: "image/png",
    url: "https://appassets.androidplatform.net/__groundwork_share/0f",
  };

  expect(decode({ text: "hello" })).toEqual({ text: "hello" });
  expect(decode({ files: [{ ...file, size: 3 }, file] }).files).toEqual([
    { ...file, size: 3 },
    file,
  ]);
  expect(() => decode({ files: [{ ...file, url: undefined }] })).toThrow();
});

test("carries every role androidTheme reads", () => {
  expect(Object.keys(AndroidSchemeColors.fields).toSorted()).toEqual(
    [...androidColorRoles].toSorted(),
  );
});

test("reads replies and messages, and ignores anything else", () => {
  expect(
    decodeIncomingText('{"type":"reply","id":1,"ok":true,"value":true}'),
  ).toEqual({ type: "reply", id: 1, ok: true, value: true });
  expect(
    decodeIncomingText(
      '{"type":"message","name":"deepLink","data":{"url":"app://x"}}',
    ),
  ).toEqual({ type: "message", name: "deepLink", data: { url: "app://x" } });
  expect(decodeIncomingText('{"type":"request","id":1,"name":"x"}')).toBe(
    undefined,
  );
  expect(decodeIncomingText("not json")).toBe(undefined);
});
