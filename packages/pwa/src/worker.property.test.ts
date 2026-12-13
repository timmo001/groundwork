/**
 * Property tests for the service worker: keeping a response never fails the
 * request it answers, whatever its status, and ongoing work's progress reads
 * as a percentage whatever numbers a service sends.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { keepResponse, pushNotification, type ShellCache } from "./worker.ts";

/**
 * A cache as the spec has it: `put` rejects a partial response, as
 * https://w3c.github.io/ServiceWorker/#cache-put says ("If innerResponse's
 * status is 206, throw a TypeError").
 */
const specCache = (): ShellCache => {
  const kept: Response[] = [];

  const open = {
    put: async (_request: RequestInfo, response: Response) => {
      if (response.status === 206) {
        throw new TypeError(
          "Partial response (status code 206) is unsupported",
        );
      }

      kept.push(response);
    },
  };

  return {
    name: "gw-shell-test",
    caches: Object.assign(Object.create(null), {
      open: async () => open,
    }),
  };
};

/** A same-origin response, as `fetch` gives the worker one. */
const basic = (status: number) =>
  Object.defineProperty(
    new Response(status === 204 ? null : "body", { status }),
    "type",
    { value: "basic" },
  );

propTest(
  "keeping a response never fails its request",
  property(gen.constantFrom(200, 204, 206, 404, 500), async (status) => {
    const response = basic(status);

    const kept = await keepResponse(
      specCache(),
      new Request("https://app.local/clip.mp4", {
        headers: status === 206 ? { range: "bytes=0-99" } : {},
      }),
      response,
    ).catch(() => "rejected");

    expect(kept, `status ${status}`).toBe(response);
  }),
);

propTest(
  "progress reads as a percentage from 0 to 100",
  property(
    gen.int({ min: 0, max: 10 }),
    gen.int({ min: 0, max: 10 }),
    (value, max) => {
      const { body } = pushNotification({
        title: "Export",
        ongoing: { id: "export", status: "Saving", progress: { value, max } },
      }).options;

      expect(body, "number").not.toMatch(/NaN|Infinity/);

      const percent = /\((\d+)%\)/.exec(body ?? "")?.[1];

      if (percent !== undefined) {
        expect(Number(percent), "range").toBeLessThanOrEqual(100);
      }
    },
  ),
);
