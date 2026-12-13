/**
 * Property tests for pairing links: a link made by `pairingUrl` reads back as
 * the same service and code, with the code in the query or the fragment.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { pairingUrl, parsePairingLink } from "./pairing.ts";

const service = gen.constantFrom(
  "https://bridge.local:9170",
  "https://bridge.local:9170/app/",
  "https://bridge.local/?tab=pair",
  "https://bridge.local/#/settings",
  "https://bridge.local/#view=list",
);

const code = gen.stringOf(
  gen.constantFrom("a", "Z", "9", "+", " ", "&", "=", "#", "%"),
  { minLength: 1, maxLength: 6 },
);

const place = gen.constantFrom("query" as const, "fragment" as const);

propTest(
  "pairingUrl reads back with parsePairingLink",
  property(service, code, place, (base, pairing, where) => {
    const link = parsePairingLink(
      pairingUrl({ service: base, code: pairing }, where),
    );

    expect(link?.code, "code").toBe(pairing);
    expect(link?.service, "service").toBe(new URL(base).href);
  }),
);
