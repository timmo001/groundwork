/**
 * Checks the client record and what crosses the wire: a new client key finds
 * its own record and is never kept in it, a record survives the service's
 * file as JSON, and the key exchange and a WebSocket's first message are
 * turned away when they aren't shaped right.
 */
import { describe, expect, test } from "bun:test";
import { Schema } from "effect";

import {
  allScopes,
  ClientRecord,
  generateClientKey,
  KeyExchangeRequest,
  NewKey,
  SocketAuth,
} from "./client.ts";
import { findByKey, hashKey, parseKey } from "./key.ts";

const prefix = { service: "kestrel", kind: "key" };
const client = { id: "c1", name: "Pixel 9", kind: "phone" };
const now = new Date("2026-12-16T09:30:00.000Z");

/** Reads JSON text as it arrives, from the service's file or the wire. */
const read = <A, I>(schema: Schema.Codec<A, I>, text: string) =>
  Schema.decodeUnknownSync(schema)(JSON.parse(text));

describe("generateClientKey", () => {
  test("keeps the key's hash, never the key, with every scope", async () => {
    const { key, record } = await generateClientKey(prefix, client, now);

    expect(parseKey(key)).toMatchObject(prefix);
    expect(record).toEqual({
      ...client,
      hash: await hashKey(key),
      scopes: allScopes,
      created: now.toISOString(),
    });
    expect(JSON.stringify(record)).not.toContain(key);
  });

  test("a key finds its own record and not another client's", async () => {
    const first = await generateClientKey(prefix, client, now);
    const second = await generateClientKey(prefix, { ...client, id: "c2" });

    const records = [first.record, second.record];

    expect(await findByKey(first.key, records)).toBe(first.record);
    expect(await findByKey(second.key, records)).toBe(second.record);
  });

  test("a record read back from the service's file is the same", async () => {
    const { record } = await generateClientKey(prefix, client, now);

    const used: ClientRecord = {
      ...client,
      hash: record.hash,
      scopes: record.scopes,
      created: record.created,
      lastUsed: now.toISOString(),
    };

    expect(read(ClientRecord, JSON.stringify(record))).toEqual(record);
    expect(read(ClientRecord, JSON.stringify(used))).toEqual(used);
  });
});

describe("on the wire", () => {
  test("the exchange takes a whole client and answers with a key for it", async () => {
    const { key } = await generateClientKey(prefix, client);

    expect(read(KeyExchangeRequest, JSON.stringify({ client }))).toEqual({
      client,
    });
    expect(read(NewKey, JSON.stringify({ key, client }))).toEqual({
      key,
      client,
    });
    expect(() =>
      read(KeyExchangeRequest, '{"client":{"id":"c1","name":"Pixel 9"}}'),
    ).toThrow();
    expect(() => read(KeyExchangeRequest, JSON.stringify(client))).toThrow();
  });

  test("a socket's first message is only an auth with a key", () => {
    expect(read(SocketAuth, '{"type":"auth","key":"k"}')).toEqual({
      type: "auth",
      key: "k",
    });

    for (const message of [
      '{"type":"hello","key":"k"}',
      '{"type":"auth"}',
      '{"type":"auth","key":1}',
      '{"key":"k"}',
      '"auth"',
      "null",
    ]) {
      expect(() => read(SocketAuth, message), message).toThrow();
    }
  });
});
