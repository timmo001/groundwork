/**
 * Tests for resolving `<MovedSections>` targets against a site's base path, so
 * root-relative destinations stay inside a mounted subpath such as `/sub/`.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import { resolveMovedSections, resolveMovedTarget } from "./moved-sections.ts";

describe("resolveMovedTarget", () => {
  test("leaves targets unchanged at the root base path", () => {
    expect(resolveMovedTarget("/#install", "/")).toBe("/#install");
    expect(resolveMovedTarget("/setup#install", "/")).toBe("/setup#install");
  });

  test("prefixes root-relative targets under a base path", () => {
    expect(resolveMovedTarget("/#install", "/sub/")).toBe("/sub/#install");
    expect(resolveMovedTarget("/#install", "/sub")).toBe("/sub/#install");
    expect(resolveMovedTarget("/setup#install", "/sub/")).toBe(
      "/sub/setup#install",
    );
    expect(resolveMovedTarget("/subscribe", "/sub/")).toBe("/sub/subscribe");
  });

  test("does not double-prefix already prefixed targets", () => {
    expect(resolveMovedTarget("/sub/#install", "/sub/")).toBe("/sub/#install");
    expect(resolveMovedTarget("/sub#install", "/sub/")).toBe("/sub#install");
    expect(resolveMovedTarget("/sub/setup", "/sub/")).toBe("/sub/setup");
    expect(resolveMovedTarget("/sub", "/sub/")).toBe("/sub");
  });

  test("leaves relative, hash-only, protocol-relative and full URLs alone", () => {
    expect(resolveMovedTarget("#install", "/sub/")).toBe("#install");
    expect(resolveMovedTarget("setup#install", "/sub/")).toBe("setup#install");
    expect(resolveMovedTarget("//example.com/a", "/sub/")).toBe(
      "//example.com/a",
    );
    expect(resolveMovedTarget("https://example.com/a", "/sub/")).toBe(
      "https://example.com/a",
    );
  });
});

describe("resolveMovedSections", () => {
  test("keeps /sub/#get-started inside /sub/", () => {
    expect(
      resolveMovedSections({ "get-started": "/#install" }, "/sub/"),
    ).toEqual({
      "get-started": "/sub/#install",
    });
  });
});
