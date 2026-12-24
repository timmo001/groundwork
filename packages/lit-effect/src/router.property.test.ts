/**
 * Property tests for the router: links it builds parse back to the same
 * route, any address parses without throwing, and addresses outside the base
 * path aren't taken for the app's own.
 *
 * @module
 */
import { expect } from "bun:test";
import { assume, gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { Schema } from "effect";
import { NoParams, NoSearch, makeRouter, route } from "./router.ts";

const routes = {
  home: route("/", NoParams, NoSearch),
  item: route(
    "/:id",
    Schema.Struct({ id: Schema.String }),
    Schema.Struct({ q: Schema.optional(Schema.String) }),
  ),
};

const router = makeRouter(routes, { basePath: "/app" });

const inHash = makeRouter(routes, { hash: true });

const text = (minLength: number) =>
  gen.stringOf(gen.constantFrom("a", "%", "/", ".", "?", "#", " ", "+", "é"), {
    minLength,
    maxLength: 3,
  });

propTest(
  "href parses back to the same params and search",
  property(text(1), text(0), gen.constantFrom(false, true), (id, q, hash) => {
    // The browser resolves these as steps in the path, as the docs say
    assume(id !== "." && id !== "..");

    const used = hash ? inHash : router;

    const link = used.href("item", {
      params: { id },
      search: q === "" ? {} : { q },
    });

    expect(
      used.parse(new URL(link, "https://example.test")),
      "location",
    ).toEqual({
      name: "item",
      params: { id },
      search: q === "" ? {} : { q },
    });
  }),
);

propTest(
  "any address parses without throwing",
  property(text(0), text(0), (first, second) => {
    const url = new URL("https://example.test");

    // Set as written, so a stray % reaches the router as it would from a link
    url.pathname = `/app/${first}/${second}`;

    expect(() => router.parse(url), "parse").not.toThrow();
  }),
);

propTest(
  "an address beside the base path isn't the app's",
  property(
    gen.stringOf(gen.constantFrom("a", "l", "e", "s"), {
      minLength: 1,
      maxLength: 3,
    }),
    (rest) => {
      const parsed = router.parse(
        new URL(`/app${rest}`, "https://example.test"),
      );

      expect(parsed.name, `/app${rest}`).toBe("notFound");
    },
  ),
);
