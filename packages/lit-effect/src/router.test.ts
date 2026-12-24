/**
 * Tests that routes match, parse and build URLs both ways, including under a
 * base path.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { Schema } from "effect";
import { NoParams, NoSearch, makeRouter, route } from "./router.ts";

const Page = Schema.NumberFromString.check(
  Schema.isInt(),
  Schema.isGreaterThanOrEqualTo(1),
);

const routes = {
  home: route("/", NoParams, NoSearch),
  issue: route(
    "/issues/:id",
    Schema.Struct({ id: Schema.String }),
    Schema.Struct({
      q: Schema.optional(Schema.String),
      page: Schema.optional(Page),
    }),
  ),
};

const router = makeRouter(routes, { basePath: "/app/" });

const inHash = makeRouter(routes, { basePath: "/app/", hash: true });

test("links and URLs round trip through the codecs", () => {
  const link = router.href("issue", {
    params: { id: "a b" },
    search: { q: "fan", page: 2 },
  });

  expect(link).toBe("/app/issues/a%20b?q=fan&page=2");

  expect(router.parse(new URL(link, "https://example.test"))).toEqual({
    name: "issue",
    params: { id: "a b" },
    search: { q: "fan", page: 2 },
  });
});

test("a bad search param is dropped, not the page", () => {
  expect(
    router.parse(new URL("https://example.test/app/issues/7?page=0&q=x")),
  ).toEqual({
    name: "issue",
    params: { id: "7" },
    search: { q: "x" },
  });
});

test("an unknown path is notFound", () => {
  expect(router.parse(new URL("https://example.test/app/nope"))).toEqual({
    name: "notFound",
    path: "/nope",
  });
});

test("with hash, links and URLs round trip through the #", () => {
  const link = inHash.href("issue", {
    params: { id: "a b" },
    search: { q: "fan", page: 2 },
    hash: "comments",
  });

  expect(link).toBe("#/issues/a%20b?q=fan&page=2#comments");

  expect(
    inHash.parse(new URL(link, "https://example.test/demo/?theme=base")),
  ).toEqual({
    name: "issue",
    params: { id: "a b" },
    search: { q: "fan", page: 2 },
  });
});

test("with hash, an empty # is home", () => {
  expect(inHash.parse(new URL("https://example.test/demo/#"))).toEqual({
    name: "home",
    params: {},
    search: {},
  });
});

test("with hash, a //name in the # isn't a host", () => {
  expect(inHash.parse(new URL("https://example.test/demo/#//name"))).toEqual({
    name: "notFound",
    path: "//name",
  });
});

test("only the latest move's answer counts", async () => {
  const address = { href: "https://example.test/app/" };

  const moveTo = (_state: null, _title: string, url: string) => {
    address.href = url;
  };

  // The browser, as far as a move reaches
  Object.assign(globalThis, {
    location: address,
    history: { pushState: moveTo, replaceState: moveTo },
    window: { scrollTo: () => undefined, dispatchEvent: () => true },
  });

  const answers: ((leave: boolean) => void)[] = [];
  const asked: Promise<boolean>[] = [];

  const { navigate } = makeRouter(routes, {
    basePath: "/app/",
    beforeLeave: () => {
      const answer = new Promise<boolean>((done) => answers.push(done));

      asked.push(answer);

      return answer;
    },
  });

  const answer = async (index: number, leave: boolean) => {
    answers[index]?.(leave);
    await asked[index];
    await Bun.sleep(0);
  };

  navigate("/app/issues/1");
  navigate("/app/issues/2");
  await answer(1, true);
  await answer(0, true);

  expect(address.href).toBe("https://example.test/app/issues/2");

  navigate("/app/issues/3");
  navigate("/app/issues/4");
  await answer(3, false);
  await answer(2, true);

  expect(address.href).toBe("https://example.test/app/issues/2");
});
