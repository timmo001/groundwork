/**
 * Tests for the version guard: a page of another version gets a 426 with
 * `server` and `client` in the body, and a call without a version, from a
 * CLI, a host or an event stream, is never held.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { refuseOtherVersion, versionGuard, versionMismatch } from "./server.ts";

const options = {
  app: "Kestrel",
  version: "1.2.0",
  anyVersion: ["/api/health"],
  guards: (path: string) => path.startsWith("/api/"),
};

const request = (path: string, version?: string) =>
  new Request(`https://app.test${path}`, {
    headers: version === undefined ? {} : { "x-kestrel-version": version },
  });

describe("refuseOtherVersion", () => {
  test("a page of another version gets a 426 with both versions", async () => {
    const response = refuseOtherVersion(
      request("/api/cameras", "1.1.0"),
      options,
    );

    expect(response?.status).toBe(426);
    expect(await response?.json()).toMatchObject({
      server: "1.2.0",
      client: "1.1.0",
    });
  });

  test("a page of the same version goes through", () => {
    expect(
      refuseOtherVersion(request("/api/cameras", "1.2.0"), options),
    ).toBeUndefined();
  });

  test("paths open to any version, or not guarded, go through", () => {
    expect(
      refuseOtherVersion(request("/api/health", "1.1.0"), options),
    ).toBeUndefined();
    expect(refuseOtherVersion(request("/", "1.1.0"), options)).toBeUndefined();
  });
});

describe("versionGuard", () => {
  const { handler } = HttpRouter.toWebHandler(
    Layer.mergeAll(
      HttpRouter.add("GET", "/api/x", HttpServerResponse.text("reached")),
      HttpRouter.middleware(Effect.succeed(versionGuard(options)), {
        global: true,
      }),
    ),
    { disableLogger: true },
  );

  // Spellings Effect's router takes to `/api/x`, or that a `Request` does.
  test.each([
    "/api/x",
    "//api/x",
    "///api/x",
    "/api//x",
    "/api/x/",
    "/API/x",
    "/%61pi/x",
    "/\\api/x",
    "//x/../api/x",
    "/api/x?q=1",
    "/api/x;q=1",
  ])("%s is held to the version", async (at) => {
    expect((await handler(request(at, "1.1.0"))).status).toBe(426);
    expect(refuseOtherVersion(request(at, "1.1.0"), options)?.status).toBe(426);
    expect((await handler(request(at))).status).toBe(200);
  });

  test("paths that reach no route never throw", async () => {
    for (const at of ["//", "/%", "/api/%zz"]) {
      const { status } = await handler(request(at, "1.1.0"));

      expect(status).toBeLessThan(500);
    }
  });
});

const path = gen
  .array(gen.constantFrom("api", "health", "cameras", "events", ""), {
    maxLength: 3,
  })
  .map((parts) => `/${parts.join("/")}`);

const version = gen.constantFrom("1.0.0", "1.2.0", "2.0.0-beta.1", "");

propTest(
  "a call without a version is never held",
  property(path, version, (at, server) => {
    expect(
      versionMismatch({ app: "kestrel", version: server }, at, undefined),
    ).toBeUndefined();
    expect(
      refuseOtherVersion(request(at), { app: "kestrel", version: server }),
    ).toBeUndefined();
  }),
);

propTest(
  "a guarded call is refused exactly when the versions differ",
  property(path, version, version, (at, server, client) => {
    const refusal = versionMismatch(
      { app: "kestrel", version: server },
      at,
      client,
    );

    if (client === server) expect(refusal).toBeUndefined();
    else expect(refusal).toMatchObject({ server, client });
  }),
);
