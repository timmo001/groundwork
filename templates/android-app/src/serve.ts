/**
 * Demo only: the small server behind the cards that can't work on the phone
 * alone. `bun run serve` starts it, and `adb reverse tcp:7371 tcp:7371` lets
 * the phone reach it as http://localhost:7371/.
 *
 * It's a push service on the push contract's routes, a picture and a file to
 * download, a pairing on the pairing contract, and a page the app opens from
 * the server, at an origin `mobile.config` allows. It keeps everything but its
 * push keys in memory, which a real service doesn't.
 *
 * Two running copies of one emulator share a Google device ID, so a push reaches
 * only one of them.
 */
import path from "node:path";
import { crc32, deflateSync } from "node:zlib";

import { NodeServices } from "@effect/platform-node";
import {
  PairingRequest,
  pairingRoutes,
} from "@timmo001/groundwork-pwa/pairing";
import {
  decodePushSubscription,
  decodePushUnsubscribe,
  pushRoutes,
  type PushPayload,
  type PushSubscription,
} from "@timmo001/groundwork-pwa/push";
import { Effect, FileSystem, Option, Schema } from "effect";
import {
  generateVAPIDKeys,
  sendNotification,
  setVapidDetails,
  WebPushError,
} from "web-push";

const port = 7371;
const address = `http://localhost:${port}/`;

/** Kept between runs: a phone's subscription only works with the keys it was made with. */
const vapidKeys = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const file = path.join(import.meta.dir, "..", "vapid.json");

  if (!(yield* fs.exists(file)))
    yield* fs.writeFileString(file, JSON.stringify(generateVAPIDKeys()), {
      mode: 0o600,
    });

  return yield* Schema.decodeEffect(
    Schema.fromJsonString(
      Schema.Struct({ publicKey: Schema.String, privateKey: Schema.String }),
    ),
  )(yield* fs.readFileString(file));
});

const vapid = await Effect.runPromise(
  vapidKeys.pipe(Effect.provide(NodeServices.layer)),
);

setVapidDetails("mailto:demo@example.com", vapid.publicKey, vapid.privateKey);

const subscriptions = new Map<string, PushSubscription>();

const sample: PushPayload = {
  title: "A push from the server",
  body: "Answer it here, or open it.",
  link: "./notifications",
  image: "picture.png",
  tag: "server",
  actions: [
    { title: "Approve", request: { path: "push/action" } },
    {
      title: "Reply",
      request: { path: "push/action" },
      reply: { placeholder: "Say something" },
    },
    { title: "Fail", request: { path: "push/fail" } },
  ],
};

const send = async (payload: PushPayload) => {
  for (const [client, subscription] of subscriptions) {
    await sendNotification(subscription, JSON.stringify(payload)).catch(
      (error: Error) => {
        // Gone at the push service, so it's dropped here too
        if (
          error instanceof WebPushError &&
          (error.statusCode === 404 || error.statusCode === 410)
        ) {
          subscriptions.delete(client);
          console.warn(
            `A subscriber was dropped: the push service answered ${error.statusCode}`,
          );
        } else console.warn("A push didn't send", error);
      },
    );
  }
};

const pngChunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const chunk = Buffer.alloc(body.length + 8);

  chunk.writeUInt32BE(data.length, 0);
  body.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(body), body.length + 4);

  return chunk;
};

/** A gradient as a PNG, so the repository holds no picture for the demo. */
const png = (width: number, height: number) => {
  const header = Buffer.alloc(13);
  const row = width * 3 + 1;
  const pixels = Buffer.alloc(row * height);

  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2], 8);

  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1)
      pixels.set(
        [(x * 255) / width, (y * 255) / height, 160],
        y * row + 1 + x * 3,
      );

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(pixels)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
};

const picture = png(640, 320);

const codes = new Map<string, number>();

/** A one-time pairing code, which stops working after five minutes. */
const pairingCode = () => {
  const code = crypto.randomUUID().slice(0, 8).toUpperCase();
  const expires = Date.now() + 5 * 60_000;

  codes.set(code, expires);

  return {
    code,
    link: `${address}?pair=${code}`,
    expires: new Date(expires).toISOString(),
  };
};

const decodePairingRequest = Schema.decodeUnknownOption(
  Schema.fromJsonString(PairingRequest),
);

// Served from another origin than the app's, with the bridge all the same
const hosted = `<!doctype html>
<html lang="en">
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>Hosted page</title>
  <style>
    :root { color-scheme: light dark; font: 16px/1.5 system-ui; }
    body { margin: 0; padding: calc(24px + env(safe-area-inset-top)) 24px; }
    a { display: inline-block; padding: 12px 0; }
  </style>
  <h1>A hosted page</h1>
  <p>This page comes from the server, not from the app.</p>
  <p id="shell">No shell answered.</p>
  <a href="https://appassets.androidplatform.net/network">Back to the app</a>
  <script>
    const shell = window.groundworkShell;
    if (shell) {
      shell.onmessage = ({ data }) => {
        const reply = JSON.parse(data);
        if (reply.id === 1 && reply.ok)
          document.querySelector("#shell").textContent =
            "The shell " + reply.value.version + " answered it.";
      };
      shell.postMessage(JSON.stringify({ type: "request", id: 1, name: "info" }));
    }
  </script>
</html>`;

// The app's page is on another origin, so it asks before it may read
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-private-network": "true",
};

const reply = (
  body: BodyInit | null,
  headers: Record<string, string> = {},
  status = 200,
) => new Response(body, { status, headers: { ...cors, ...headers } });

const json = (value: Schema.Json) =>
  reply(JSON.stringify(value), { "content-type": "application/json" });

const empty = (status = 204) => reply(null, {}, status);

Bun.serve({
  port,
  hostname: "127.0.0.1",
  fetch: async (request) => {
    const { pathname, searchParams } = new URL(request.url);
    const route = pathname.slice(1);

    console.log(request.method, pathname);

    if (request.method === "OPTIONS") return empty();

    if (route === pushRoutes.vapidKey)
      return json({ publicKey: vapid.publicKey });

    if (route === pushRoutes.subscriptions) {
      const text = await request.text();

      if (request.method === "POST") {
        const subscription = decodePushSubscription(text);

        if (subscription === undefined) return empty(400);

        subscriptions.set(subscription.client.id, subscription);

        return empty();
      }

      if (request.method === "DELETE") {
        const gone = decodePushUnsubscribe(text);

        for (const [client, { endpoint }] of subscriptions)
          if (endpoint === gone?.endpoint) subscriptions.delete(client);

        return empty();
      }
    }

    // `?delay=10` leaves time to close the app first
    if (route === "push/test" && request.method === "POST") {
      const delay = Number(searchParams.get("delay") ?? 0);

      setTimeout(() => void send(sample), delay * 1000);

      return json({ subscriptions: subscriptions.size });
    }

    // What the push's buttons send: one taken, one turned down
    if (route === "push/action") return empty();

    if (route === "push/fail") return empty(500);

    if (route === "picture.png")
      return reply(picture, { "content-type": "image/png" });

    if (route === "download.txt")
      return reply("Downloaded from the Groundwork demo's server.\n", {
        "content-type": "text/plain",
        "content-disposition":
          'attachment; filename="groundwork-demo-download.txt"',
      });

    if (route === "pairing-code") return json(pairingCode());

    if (route === pairingRoutes.pair && request.method === "POST") {
      const asked = Option.getOrUndefined(
        decodePairingRequest(await request.text()),
      );

      const expires = asked && codes.get(asked.code);

      if (asked === undefined || expires === undefined || expires < Date.now())
        return empty(403);

      codes.delete(asked.code);

      return json({
        token: crypto.randomUUID(),
        service: { id: "groundwork-demo", name: "Groundwork demo server" },
      });
    }

    if (route === "hosted")
      return reply(hosted, { "content-type": "text/html" });

    return empty(404);
  },
});

const { code, link } = pairingCode();

console.log(`The demo's server is at ${address}`);

console.log(`Reach it from the phone: adb reverse tcp:${port} tcp:${port}`);

console.log(`Pair with ${code} or ${link}`);
