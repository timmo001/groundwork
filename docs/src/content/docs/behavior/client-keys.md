---
title: Client keys
description: How a client proves who it is to a service, with a key of its own that can be removed alone.
---

How a client proves who it is to a service: Home Assistant, a phone, a CLI, a web client or a script. Every client has a key of its own, so removing one stops only that client. The TypeScript pieces are in `@timmo001/groundwork-auth`: `generateKey`, `parseKey`, `hashKey` and `findByKey` in `.`, and the `ClientRecord`, `NewKey`, `KeyExchangeRequest` and `SocketAuth` Schemas in `./client`. A service in another language follows this section and the shared [test vectors](https://github.com/timmo001/groundwork/blob/main/packages/auth/test-vectors.json), which are sample keys with their checksums and hashes, and keys it must turn away.

- **Two ways to get one, same result.** [Pair](/behavior/pairing) with a one-time code, or make a key by hand in the service's web UI or CLI for something that can't scan or open a link. A key made by hand shows once, in a [`gw-copy`](/components/other-display#copy), and never again.
- **Named and listed.** Each key belongs to a client with a name (Home Assistant, Pixel 9, CLI on desk), its kind, when it was made and when it was last used. The service lists them under [Devices](/behavior/pairing#devices), where Remove ends a key at once.
- **All or nothing, to start.** A key can do anything its service does. Each record keeps `scopes: ["all"]`, so a service that later needs read-only or control-only keys adds scope names without changing the record or reissuing keys.

## The key

`<service>_<kind>_<random><checksum>`, such as `kestrel_key_…`:

- **The prefix** names the service and the kind of key, so a leaked key says where it's from and a secret scanner can match it.
- **The random part** is 43 base62 characters from a CSPRNG, which is 256 bits.
- **The checksum** is the CRC32 of everything before it, as 6 base62 characters. A client or scanner can then reject a mistyped or truncated key without asking the service.

## Keeping and checking keys

- **Only a hash.** The service keeps the SHA-256 of each key, never the key. A slow password hash such as Argon2 is for guessable passwords; a key with 256 random bits can't be guessed, so one round of SHA-256 is enough. The file holding the hashes is readable only by the service's user.
- **Constant time.** It finds a key by its hash and compares in constant time. A key with a bad checksum is turned away before any lookup.
- **Never logged.** Keys never go in a log, an error or analytics, as with [pairing codes](/behavior/pairing#security).

## Sending a key

- **A header wherever one can go.** `Authorization: Bearer <key>` on every request.
- **WebSockets: the first message.** A browser can't set headers on a WebSocket, so the client sends `{ "type": "auth", "key": "<key>" }` as its first message, and the service closes the socket if that's not right.
- **Media: a short-lived signed URL.** An `<img>`, `<video>` or download link can't send a header either. The client asks the service, with its key, to sign the path, and the URL carries that signature with an expiry of a few minutes rather than the key.
- **A client that only takes a URL: `?key=<key>`.** Some clients have nowhere to put a header or a first message, such as Home Assistant's MCP integration set up by hand, which takes only a server URL. The key goes in the URL's query only on the routes those clients use, such as an MCP endpoint, and every other route turns it away. The service never logs that URL or its query, and [Devices](/behavior/pairing#devices) shows which keys came in through a URL, so the person knows which to remove if a URL leaks. It's an exception: a client that can send a header does.

## The owner key

- **On first start**, the service writes an owner key to a file only its user can read and prints where it is. That key makes the first others, through the web UI or the CLI.
- **Getting back in.** If every key is removed, a CLI command on the host makes a new owner key. It works only on the host, as the service's user, so it needs no key of its own.

## Moving from one shared token

A service that had one token for every client moves to keys in a single release, following [only the latest version](/principles):

1. **The release that adds keys** accepts the old token in one place only: `POST keys/exchange`, which trades it for the calling client's own key, `{ key, client }`. Every other route takes keys only.
2. **Clients update in step.** Each client's matching release calls the exchange once, keeps its new key and signs in again with it. A client the person has to sign in again says so.
3. **The next release** removes the exchange and the old token, as soon as the clients that needed it have shipped.

A service with clients it doesn't release itself, such as a Home Assistant integration, waits only for that client's next release, then drops the old token straight after.

Sources: [RFC 6750](https://datatracker.ietf.org/doc/html/rfc6750) (Bearer tokens, and §5.3 on keeping them out of URLs), GitHub's [token formats](https://github.blog/engineering/platform-security/behind-githubs-new-authentication-token-formats/) (prefixes, base62 and a CRC32 checksum), OWASP's [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) (slow hashes are for passwords) and [Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) cheat sheets, and Home Assistant's [WebSocket API](https://developers.home-assistant.io/docs/api/websocket/#authentication-phase) (authentication as the first message).
