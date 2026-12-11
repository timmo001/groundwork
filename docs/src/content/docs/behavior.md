---
title: Behavior
description: How CLIs, agent tools, status, notifications and interfaces behave, so every tool works alike.
---

The parts that aren't pixels. A new system follows these, and the [`cli-tool` template](https://github.com/timmo001/groundwork/tree/main/templates/cli-tool) shows each one working.

## CLIs

- One Effect CLI tree per system. The same tree feeds the CLI, Code Mode and MCP, so a new command reaches all three at once.
- Every command that returns data takes `--json`, which is the agent interface.
- When there's nothing to do, say so in one line and exit 0.
- Choices are a multi-select with the sensible ones ticked, and Enter runs them. `--yes`, `--json` or no terminal skips the picker.
- Long runs print numbered sections with one line each (`[3/7] mise tools`) and stream as they go.
- `--check` lists what would change without changing anything; `--force` skips the check.
- Help, completions and a generated reference come from the tree.
- Plain output uses the terminal's 16 ANSI colors and respects `NO_COLOR`.

## Agents

Every system gets the same agent surface:

| Surface | What it is |
| --- | --- |
| Code Mode | A manifest from `<tool> agent tools --json`, the shape `dot` already prints |
| MCP | A server on stdio from the same operations |
| Skill | A tool-owned skill in the repository's `skills/`, published on skills.sh and as a Claude Code marketplace |

An agent tries Code Mode first, then MCP, then the CLI with `--json`, and the skill says so.

Each operation has one access class, which decides how agents may use it:

| Access | Code Mode | MCP |
| --- | --- | --- |
| Read | Read | A read-only tool |
| Write | Write | A tool |
| Ask every time (fixes, anything destructive) | Write, always asks | A tool marked destructive |
| Power (reboot, shut down) | Write, always asks | Left out unless the server starts with `--allow-power` |

Long commands run as jobs only, so an agent starts them and comes back for the result.

### Publishing the skill

Skills for using the tool go in `skills/<name>/SKILL.md`. Skills for working on the repository itself stay in `.agents/skills/`. Every repository with a `skills/` folder has two files at its root, and the [`cli-tool` template](https://github.com/timmo001/groundwork/tree/main/templates/cli-tool) has both:

| File | For |
| --- | --- |
| `skills.sh.json` | The [Skills CLI](https://skills.sh), grouping the skills into those for using the tool and those for working on it |
| `.claude-plugin/marketplace.json` | Claude Code, with one plugin whose source is `./skills` |

The docs site publishes the same `skills/` folder at `/.well-known/agent-skills/` through docs-kit, so it can be installed from the site's address too. Give the tool's skill the site's name (the slug of its `title`), so it replaces the docs skill Blume generates, and have it point at the site's `llms.txt` and `/mcp` so agents still find the docs.

The docs site gets an Agents page listing each surface, every operation with its access, and how to install the skill:

```bash
npx skills add timmo001/<repo> --skill <tool>
npx skills add https://<site> --skill <tool>
```

```text
/plugin install <tool> --marketplace timmo001/<repo>
```

## Status and notifications

- One status source per system, as `dot updates status --json` is for updates. The bar widget, the OpenCode footer, the CLI and the panel all read it, so each shows the same counts.
- The bar counts what needs you, and hides in quiet hours.
- Avoid toasts. Show an outcome where it happened (the button, such as a [`gw-action-button`](/components/actions#action-button), a popover from it, or the page), app-wide state in a slim bar, and anything that needs you as a notification. A toast never has an action. Nothing for green runs.

## Notifications

The notification center is the one place an app tells you it needs you. A notification is a pointer to a page: clicking it goes there, and the page has the details.

- **It's yours if** you caused it, you need to decide something, or it's about something you own: a restart after your update, an update to install, a device found, a failed sign-in. How the system works (startup steps, logs, background jobs) stays out.
- **The app decides how loud it is.** An alert shows by the notifications entry until you act on it or hide it; a passive one only goes to the center. Both are the same card in both places, with the same actions.
- **Hiding isn't dismissing.** A hidden alert moves to the center and comes back only when its state changes.
- **System notifications clear themselves.** A pending restart goes when you restart; you dismiss your own.
- **Like ones stack.** One restart notification lists everything that asked; "3 devices discovered" is one card.
- Decisions go to the Plannotator Inbox; reviews go through Plannotator, not GitHub.

## What's new

How an app tells people what changed once it has updated, from notes in the [release notes format](/conventions/release-notes).

- **What's new is about the version you're on.** An update to install is about the next one, and it's a [notification](#notifications). What's new comes once it's installed.
- **A new install shows nothing.** Its first run keeps the version it's on as seen.
- **Each version shows once.** Releases skipped since the last one seen show together, newest first, up to five, with a link to the rest in the docs site's changelog.
- **Nothing opens over what someone's doing.** Anything that opens by itself waits until the app is idle.
- **It's always one step away.** A What's new entry in the app's help or about menu, or a `changelog` command, shows it again.
- **Offline, it waits.** When the notes can't be read, nothing shows and the version isn't kept as seen, so the next start tries again.

| Surface | After an update | Any time |
| --- | --- | --- |
| Web app | A tip at the top of the home page: an [alert](/components/display#alert) with the version, the summary, See what's new and Dismiss. The help menu's What's new entry has a dot until it's opened | The What's new entry |
| TUI | A What's new dialog, once, when the app is idle on its first screen, never over a command given on the command line | A menu entry and the help |
| CLI | One line on stderr, only on a terminal and never with `--json`: `Updated to 0.64.0: <summary>. Run "tool changelog" for what's new.` | `tool changelog`, with `--json` for agents |

The `changelog` export of `@timmo001/groundwork-tokens` does the reading and the deciding. `githubReleases` reads the notes from GitHub, or `docsReleases` from the docs site's changelog for a repository that doesn't cut releases. `whatsNew` takes the running version and the last one seen, and gives the releases to show and the version to keep. Read only when the running version is newer than the one seen, so the app asks once per update rather than on every start.

A web app keeps the version seen in its browser storage, under `<app>:whats-new:seen` through `getStorage()`, and a TUI or CLI in a file in `$XDG_STATE_HOME/<app>/`. A page reads GitHub's releases directly; a docs site's changelog it reads through the app's own server.

## Push

One way for a service to reach phones when its app is closed, so the PWA and the Android shell share one client and every service sends one shape. The Schemas are in `@timmo001/groundwork-pwa/push`.

| Route | Does |
| --- | --- |
| `GET push/vapid-key` | The service's VAPID public key, `{ publicKey }`, for the client to subscribe with |
| `POST push/subscriptions` | Keeps a `PushSubscription`: the endpoint, its `p256dh` and `auth` keys, and the client (`id`, `name`, `platform`). A known client's new one replaces its last |
| `DELETE push/subscriptions` | Drops the subscription with `{ endpoint }` |

- **Subscribing.** The PWA subscribes through its service worker's `pushManager` with the VAPID key. The shell registers with UnifiedPush, falling back to the embedded FCM distributor, and posts that endpoint the same way.
- **Sending.** The service encrypts each `PushPayload` with a Web Push library and its VAPID keys, which reaches the browser's push service and a UnifiedPush endpoint alike. A `404` or `410` from the endpoint means the subscription is gone, so the service drops it.
- **The payload.** `title`, then optional `body`, `tone`, `link` (a page in the app, relative to its scope), `actions` (buttons, each a `title` and a `link` of its own), `image` (a picture shown large, relative to the scope like `link` and fetched with the app's sign-in), `tag` (like ones replace each other), `level` (`alert` or `passive`, as in [Notifications](#notifications)), `ongoing` and the app's own `data`.
- **Ongoing work.** `ongoing` has an `id`, a `status`, an optional `progress` of `{ value, max }`, an optional `started` (Unix milliseconds) and `done`. Each push with the same id updates one notification, shown as a Live Update on Android 16 and a plain ongoing one below it, until `done`. With `started`, Android shows a timer counting up from then, which ticks by itself, and a browser says when it started.
- Clients read a push with `decodePushPayload`, which turns anything else away rather than showing it.

## Pairing

Connecting a phone or another device to a service without typing an address or a credential. The device trades a one-time code for a key of its own, so pairing is how a client gets a key. The Schemas and helpers are in `@timmo001/groundwork-pwa/pairing`, and the screens are [`gw-pairing`](/components/display#pairing), [`gw-copy`](/components/display#copy) and [`gw-qr`](/components/display#qr-code).

1. **The link.** The service makes a one-time code and shows its base URL with `?pair=<code>`, or `#pair=<code>` to keep it out of request logs (`pairingUrl`). The code works once and expires a few minutes after it's made.
2. **Opening it.** The app opens the link, or scans it with `scanPairingLink` from the camera, where the browser has the Barcode Detection API (`canScan`). The page starts the camera and owns the permission prompt; the Android shell passes it through. An app opened by the link reads it with `takePairingLink`, which takes the code out of the address bar.
3. **The handshake.** The app posts `{ code, client }` to `POST pair`. The service checks the code, forgets it, and answers with `{ token, service: { id, name } }`. `pair` does the round trip.
4. **After.** The app sends `Authorization: Bearer <token>` from then on. The service records the client with when it paired and when it was last seen, and lists them so one can be removed, which ends its token.

The same client `id` goes in the pairing and in the push subscription, so removing a client stops its pushes too.

### Showing a code

The service's own page, on a laptop or a phone already paired, shows the code three ways at once, so whatever's in hand works:

- **A QR code of the link**, always, since a laptop's camera scans too. It's black on white with a quiet zone of four modules on every side in every theme, mode and forced colors, and at least `10rem` across, so a phone reads each module.
- **The code in large monospace text, in groups of four**, such as `4F9C-82KD`, to type on a device with no camera.
- **A Copy button for the link**, which says `Copied` for a moment and announces it, to send it to a device by message.
- **A countdown** of when it stops working, such as `Works once. Expires in 4:07`. When it runs out, the code is hidden, it says the code expired, and Make a new code brings another. Making a new one ends the last.
- **The paired state, in place.** Once a device uses the code, it says which, such as `Paired with Pixel 9`, then goes back to the list of devices.

`gw-pairing` is all of this, given the app's function that makes a code and one that waits for it to be used.

### The service's side

The service has two routes for pairing: one that makes a code, for its own page, and `POST pair`, for the device.

- **Making a code.** Only someone the service already trusts makes a code: the owner's page or CLI, sending its own key. The route is the service's own, such as `POST api/pair/code`, since only its own page calls it. It answers a `PairingCode`, `{ code, link, expires }`, with the link from `pairingUrl` and `expires` as an ISO date, and `gw-pairing` takes it as it is. A new code ends the one before it.
- **Waiting for it.** The page learns the code was used however suits the service, such as an event on a stream it already has, or polling the devices list. That's `gw-pairing`'s `wait`, which resolves with the device's name.
- **Taking a code.** `POST pair` needs no key, since the code is the credential. The body is a `PairingRequest`: the code and the client, `{ id, name, platform }`. The service runs the code through `normalizePairingCode`, compares it in constant time, and forgets it once it's used.

| Answer | When |
| --- | --- |
| `200` with a `Pairing` | The code is right and still open: `{ token, service: { id, name } }` |
| `400` | The body isn't a `PairingRequest` |
| `401` | The code is wrong, used or expired, with the same answer for each, so a guesser learns nothing |
| `429` with `Retry-After` | The service is in its [lockout](#security) after repeated wrong codes |

- **Keeping the client.** The service makes the client's key and keeps it as [Security](#security) says, beside the client's `id`, name and platform, and lists it under [Devices](#devices). A client that pairs again with the same `id` replaces its old key rather than adding a second device.

`PairingCode`, `PairingRequest` and `Pairing` in `./pairing` are the bodies as Schemas, so a service on Effect checks them the same way the app does. A service in another language follows the table above.

### Entering a code

The device that pairs has one field that takes either a pasted link or a typed code, so nobody has to know which they have. It ignores case, spaces and dashes, so `4f9c 82kd` is `4F9C82KD`, and a bare code pairs with the service the app already knows. `parsePairingInput(text, service)` reads both; `normalizePairingCode` is the typed part alone.

Codes avoid characters that read alike: Crockford's base32 (digits and capitals without I, L, O and U) gives 40 bits in 8 characters. A service that takes I, L and O as typos for 1, 1 and 0 accepts what someone reads off the screen.

### Devices

The service lists every paired device: its name and kind, when it paired, when it was last seen, and Remove, which ends that device's key at once. A device that's removed has to pair again.

### Security

- **Codes come from a CSPRNG and work once.** The service forgets a code as it's used, and when a new one is made.
- **Short expiry.** Five minutes: long enough to fetch a phone and scan, short enough that a code someone saw over a shoulder or in a screenshot has gone.
- **Lockout.** After repeated wrong codes, such as 10 in 5 minutes, the service stops taking codes for a while and drops the open ones, counted on the service rather than per address, so a guesser can't spread out. With 40 bits and a lockout, guessing a live code is out of reach.
- **Nothing secret in logs.** Codes, links that carry them and keys never go in a log, an error or analytics. A fragment link never reaches the server's request log, and the app takes it out of the address bar once it's read.
- **One key per client, stored hashed.** Each device gets its own key, as [Client keys](#client-keys) sets out.
- **Show what's being paired.** The paired state names the device, so the person who made the code sees whether the one they meant used it.

Sources: [RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) on device codes (§5.1 brute forcing, §5.4 phishing and lifetime, §6.1 characters and dashes), OWASP's [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) (single-use expiring tokens), [Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#account-lockout) (lockout) and [Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude) (what to leave out) cheat sheets, DENSO WAVE on the [QR quiet zone](https://www.qrcode.com/en/howto/code.html) (ISO/IEC 18004), and ML Kit's [barcode scanning](https://developers.google.com/ml-kit/vision/barcode-scanning/android#input-image-guidelines) guidance on module size.

## Client keys

How a client proves who it is to a service: Home Assistant, a phone, a CLI, a web client or a script. Every client has a key of its own, so removing one stops only that client. The TypeScript pieces are in `@timmo001/groundwork-auth`: `generateKey`, `parseKey`, `hashKey` and `findByKey` in `.`, and the `ClientRecord`, `NewKey`, `KeyExchangeRequest` and `SocketAuth` Schemas in `./client`. A service in another language follows this section and the shared [test vectors](https://github.com/timmo001/groundwork/blob/main/packages/auth/test-vectors.json), which are sample keys with their checksums and hashes, and keys it must turn away.

- **Two ways to get one, same result.** [Pair](#pairing) with a one-time code, or make a key by hand in the service's web UI or CLI for something that can't scan or open a link. A key made by hand shows once, in a [`gw-copy`](/components/display#copy), and never again.
- **Named and listed.** Each key belongs to a client with a name (Home Assistant, Pixel 9, CLI on desk), its kind, when it was made and when it was last used. The service lists them under [Devices](#devices), where Remove ends a key at once.
- **All or nothing, to start.** A key can do anything its service does. Each record keeps `scopes: ["all"]`, so a service that later needs read-only or control-only keys adds scope names without changing the record or reissuing keys.

### The key

`<service>_<kind>_<random><checksum>`, such as `kestrel_key_…`:

- **The prefix** names the service and the kind of key, so a leaked key says where it's from and a secret scanner can match it.
- **The random part** is 43 base62 characters from a CSPRNG, which is 256 bits.
- **The checksum** is the CRC32 of everything before it, as 6 base62 characters. A client or scanner can then reject a mistyped or truncated key without asking the service.

### Keeping and checking keys

- **Only a hash.** The service keeps the SHA-256 of each key, never the key. A slow password hash such as Argon2 is for guessable passwords; a key with 256 random bits can't be guessed, so one round of SHA-256 is enough. The file holding the hashes is readable only by the service's user.
- **Constant time.** It finds a key by its hash and compares in constant time. A key with a bad checksum is turned away before any lookup.
- **Never logged.** Keys never go in a log, an error or analytics, as with [pairing codes](#security).

### Sending a key

- **A header wherever one can go.** `Authorization: Bearer <key>` on every request.
- **WebSockets: the first message.** A browser can't set headers on a WebSocket, so the client sends `{ "type": "auth", "key": "<key>" }` as its first message, and the service closes the socket if that's not right.
- **Media: a short-lived signed URL.** An `<img>`, `<video>` or download link can't send a header either. The client asks the service, with its key, to sign the path, and the URL carries that signature with an expiry of a few minutes rather than the key.
- **A client that only takes a URL: `?key=<key>`.** Some clients have nowhere to put a header or a first message, such as Home Assistant's MCP integration set up by hand, which takes only a server URL. The key goes in the URL's query only on the routes those clients use, such as an MCP endpoint, and every other route turns it away. The service never logs that URL or its query, and [Devices](#devices) shows which keys came in through a URL, so the person knows which to remove if a URL leaks. It's an exception: a client that can send a header does.

### The owner key

- **On first start**, the service writes an owner key to a file only its user can read and prints where it is. That key makes the first others, through the web UI or the CLI.
- **Getting back in.** If every key is removed, a CLI command on the host makes a new owner key. It works only on the host, as the service's user, so it needs no key of its own.

### Moving from one shared token

A service that had one token for every client moves to keys in a single release, following [only the latest version](/principles):

1. **The release that adds keys** accepts the old token in one place only: `POST keys/exchange`, which trades it for the calling client's own key, `{ key, client }`. Every other route takes keys only.
2. **Clients update in step.** Each client's matching release calls the exchange once, keeps its new key and signs in again with it. A client the person has to sign in again says so.
3. **The next release** removes the exchange and the old token, as soon as the clients that needed it have shipped.

A service with clients it doesn't release itself, such as a Home Assistant integration, waits only for that client's next release, then drops the old token straight after.

Sources: [RFC 6750](https://datatracker.ietf.org/doc/html/rfc6750) (Bearer tokens, and §5.3 on keeping them out of URLs), GitHub's [token formats](https://github.blog/engineering/platform-security/behind-githubs-new-authentication-token-formats/) (prefixes, base62 and a CRC32 checksum), OWASP's [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) (slow hashes are for passwords) and [Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) cheat sheets, and Home Assistant's [WebSocket API](https://developers.home-assistant.io/docs/api/websocket/#authentication-phase) (authentication as the first message).

## Interfaces

How an app's pages hold up as they grow. Groundwork's components do most of this themselves, so a page gets it by using them: [tables](/components/display#table) and [expansion panels](/components/display#expansion-panel) keep their own view state and draw on open, and long lists are windowed.

Agents building, laying out or reviewing a page or app on Groundwork load the `groundwork-interfaces` skill, which checks these rules with the [foundations](/foundations) they rest on: [touch targets](/foundations/spacing#touch-targets), [layout](/foundations/layout) and [motion](/foundations/motion).

### View state

How someone has set a view up to read it: the sort, the search, folded sections, filters and the chosen tab. It isn't data, which comes from the server, and it isn't a setting, which is an app-wide preference.

- The page sets how a view starts. The browser keeps only what someone changes, so a new default still reaches anyone who never touched it.
- It comes back as it was left, in that browser, under a `storage-key`. Keys read `app:view:part`, such as `upkeep:jobs:table`.
- A component with a `storage-key` keeps its own view state, so the page never has to. Code that keeps something of its own reads and writes through the same `getStorage()`.
- It goes in the URL only when a link should carry it, such as a search someone would share.

### Unsaved changes

A form that saves with a button, such as a settings page, holds edits until it's saved.

- Save is disabled until something changes, and again once it's saved.
- Leaving with unsaved changes asks first: a link to another page, back or forward, and closing or reloading the tab. Leaving puts the form back as it was saved.
- `DirtyState` and `confirmLeave` in groundwork-ui do both, and the router's `beforeLeave` holds the page while it asks. A dialog or popover that holds edits asks in place instead, through its own `dirty`.

### Folds

Expansion panels, and the groups in a table or list.

- Each starts as the page chooses: folded for long or reference content, open for what needs you.
- What's in a fold is drawn the first time it opens, never with the page, and stays drawn after that. With `gw-expansion`, that's its `draw`.
- Group headings sit on the page's own surface, the bottom layer, and the rows or cards in them sit raised on top.

### Long content

Anything that can grow past a screen, such as a table, a list, a feed or a diff, draws only the part in view. Inside a fold or a panel, it scrolls in its own frame up to a maximum height (`contained`), rather than stretching the page. Scrolling past either end of the frame scrolls the page, and so does scrolling over a frame with nothing more to show.

### Respond first

A press shows its result in the same frame: the fold opens and the chevron turns. The work it starts, such as a request, marking something read or drawing heavy content, waits until after that frame. A write shows at once and rolls back if it fails.

Every press shows something at once: its result, or that it's on its way. Under a tenth of a second feels instant and needs nothing more; anything longer shows it's waiting. Every Groundwork control shows it's pressed within `--gw-motion-instant` (75ms), a tint and, on a button, a slight shrink, so the press is seen before the action answers.

- **Pending, for an action that waits on a device or a server and can be pressed again**, such as moving a camera a step. The control gently pulses until the answer comes, and keeps taking presses, each one counted, until the last has answered. Under reduced motion the pulse is a steady dim. `gw-button`'s `pending` attribute draws it, and `button.waitFor(request)` sets it until every press has answered.
- **Loading, for an action that mustn't run twice**, such as saving or signing in. The button shows a ring and takes no more presses until it's done, as `gw-button`'s `loading` does.
- **A result that takes longer than a few seconds** shows its progress where it was asked for, and the person can go on with other things meanwhile.

### Loading

- A skeleton shaped like the content, for each part rather than the whole page, so nothing jumps when the data arrives.
- A refresh keeps the last data on screen.
- A spinner is only for an action in progress, never for content.

### Refreshing

Polling and live changes redraw only what changed, keyed by each item's id. They never reset view state, the scroll position or open folds.

### Text

Written text from people or agents, such as a description, a reason or a summary, renders as markdown, sanitized. Short plain values, such as a name or a version, stay plain text.

### Modes

A mode changes what a drag or a key does, such as Move, where a drag on a camera's picture steers it rather than panning. A mode no one notices is one that surprises them, so:

- **Turned on by a labeled control on what it acts on**, never by a gesture or a hidden key alone.
- **Named in text while it's on**, beside its controls, with a clear Done that turns it off. Esc turns it off too.
- **Its controls sit off the content**, beside or under it, never over the picture they steer.
- **Settings that rarely change go in a settings sheet**, not among the mode's controls.

### One press, one thing

A press does what it's on, and only that.

- A press that closes an overlay, such as one outside a popover, never also presses what's under it. Groundwork's popups lay a [scrim](/components/overlays#clicks-outside) that takes it.
- Pressing the button that opened a popover closes it, rather than closing it and opening it again. The scrim takes that press, so it does. A key that opens it, such as `?`, calls `popover.toggle(button)`.
- A tap that ends a swipe presses nothing, as [Touch](#touch) sets out.
- A press on a control inside something pressable, such as a button on a tile, does the control's thing and never the tile's too.

### Keys

A page's own shortcuts, such as `k` to play or the arrows to step, never take a key from something that already uses it:

- **Typing.** Nothing fires while a field, a text area or anything editable has the focus.
- **Controls that own their keys.** The arrows stay with a toggle, a slider, a list or a menu that has the focus, and Space and Enter with a button.
- **Overlays.** While a popover, a sheet or a dialog is open, its keys are its own, and the page's shortcuts wait until it closes.
- **Esc closes only the topmost overlay**, one at a time, then ends a mode.
- **Modifier keys** (Ctrl, Cmd, Alt) belong to the browser and the system, unless a shortcut is written with one.
- **Single keys belong to a region.** A shortcut that's one letter, number or symbol, such as `k` or `?`, works only while the focus is in what it acts on, such as the player, since speech input types letters and would set them off anywhere else. Give the region `tabindex="0"`, so a click or Tab into it gives it the focus. An app whose one-letter shortcuts work page-wide instead gives people a setting that turns them off.

`?` opens the page's help where there are shortcuts, as [Help](#help) sets out.

`shortcutKey(event, { within, singleKeys })` from `@timmo001/groundwork-ui` follows these rules: it gives the shortcut a key press asks for, or `undefined` where the key belongs to something else. `within` is the region, and a key outside it counts for nothing; `singleKeys: false` is the setting's off.

```ts
import { shortcutKey } from "@timmo001/groundwork-ui";

player.tabIndex = 0;

player.addEventListener("keydown", (event) => {
  const key = shortcutKey(event, { within: player });

  if (key === "k") togglePlay();
  else if (key === "?") help.toggle(helpButton);
  else return;

  event.preventDefault();
});
```

### Touch

One set of gestures on a touch screen, so a swipe does the same thing in every app. They belong on a surface that fills the view, such as a player's picture or a photo, never on a page that scrolls.

| Gesture | Does |
| --- | --- |
| 1 finger up or down | Shows or hides the controls over the picture, in full screen or a phone on its side |
| 1 finger left or right | The next or previous item, or a seek |
| 2 fingers left or right | The next or previous larger step, such as a day or a chapter |
| 3 fingers up or down | Opens or closes the help |
| Pinch | Zooms in or out |
| Double tap | Focuses one item, such as showing one camera alone |

Left goes forward, as a finger pulls the next item in from the right. An app leaves out the gestures it has nothing for, and never gives one of these a different meaning.

The rules:

- **Never on what a drag already moves.** A zoomed picture, a camera being steered, a slider, a popover or the controls themselves take their own drags, so a touch that starts on one isn't a swipe.
- **Never also a click.** The tap that ends a swipe presses nothing, and a pinch or a touch the browser takes over, such as to scroll, is no gesture at all.
- **A swipe is a clear one.** At least 48px, along one axis twice as far as across it, with every finger moving the same way and two fingers spreading or closing no more than 40px.
- **The surface owns its touches.** Give it `touch-action: none`, or `pan-y` where the page still scrolls through it, so the browser doesn't scroll or zoom the page under a gesture.

`onSwipe(element, listener, options?)` in groundwork-ui recognizes them, with the rules above built in. Every listener on an element shares one recognizer, so the controls and the page can each listen to the same surface, and it returns a function that stops listening. `ignore` is a selector for what a drag already moves, and `distance` and `pinch` change the thresholds. `swipeOf(fingers, options?)` reads a swipe from fingers an app tracks itself.

```ts
import { onSwipe } from "@timmo001/groundwork-ui";

onSwipe(
  stage,
  ({ fingers, direction }) => {
    if (fingers === 1 && direction === "left") next();
    if (fingers === 1 && direction === "right") previous();
    if (fingers === 3 && direction === "up") help.show();
    if (fingers === 3 && direction === "down") help.close();
  },
  { ignore: "[data-movable], gw-range, gw-popover" },
);
```

#### Help

Every page with gestures or shortcuts has help: a plain button with a `?` icon, labeled Help, and the `?` key. Pressing either again closes it. It lists the gestures where there's a touch screen and the keys where there's likely a keyboard, in sections by what they act on, such as the player, the timeline and the page, with each key drawn as a key (`<kbd>`). A laptop with a touch screen shows both; a phone shows only the gestures.

A [key list](/components/overlays#key-list) lays the list out, with `input="touch"` or `input="keys"` to show it only where it applies. `touchQuery` and `noKeyboardQuery` from `@timmo001/groundwork-ui` are the same tests as media queries, for an app's own styles:

```css
/* The gestures, where any pointer is a finger (touchQuery) */
@media not (any-pointer: coarse) {
  .touch-only {
    display: none;
  }
}

/* The keys, unless a finger is the only way to point (noKeyboardQuery) */
@media (any-pointer: coarse) and (any-hover: none) {
  .keys-only {
    display: none;
  }
}
```

#### Controls over a picture

In full screen, or on a phone on its side, a player's controls sit over its picture and slide down off the bottom edge once they've been left alone for 3 seconds while it plays, as a video player's do, while the handle rises in their place. They stay while it's paused, or while more of their rows are open: only the first row shows at first, and a tab at its edge opens the rest, which grow in rather than appear.

- **Only what does nothing else wakes them:** a tap where there's nothing to press (one that moved less than 10px), a 1 finger swipe up, a key, a mouse moving, or a handle at the bottom in the middle that shows while they're hidden, at least 64 by 44px so a finger finds it. The control bar's tab is the same size while it's over the picture.
- **Pulling them down moves them with the finger.** Let go past half way, or flung down faster than about 500px a second, they go on down; otherwise they spring back.
- **A press on a control does its own thing.** A button, a slider, a tile or a camera's own controls never wake or hide the bar, and their press is never swallowed. A tap that does toggle the bar presses nothing else. Only what's inside the stage counts as a control: the stage itself, and anything around it, can be focusable, such as with `tabindex="0"` for [single keys](#keys), and a tap on the picture still wakes or hides the bar.
- **Keep clear of the screen's edges.** Everything that can be pressed stays out of a phone's rounded corners and the middle of its sides, where a punch hole or notch sits in landscape: an inline margin of `--gw-safe-inline`, at least `1.5rem` or the safe area where that's wider, and `--gw-safe-bottom` under the bar and the handle. [A phone on its side](/foundations/layout#a-phone-on-its-side) has the tokens and the viewport setting they need.
- **Turning a phone on its side** goes full screen, and turning it back upright leaves.

`overlayControls(bar, options?)` from `@timmo001/groundwork-ui` does all of this. It puts `bar` over the bottom of `stage` (its parent by default) while the phone is on its side (`sidewaysQuery`) or the player is in full screen, and under it otherwise. It marks the stage `data-overlay` and the bar `data-over`, and `data-hidden` while the bar is away, for an app's own styles. The stage also gets `--gw-overlay-controls-height`: the bar's visible height while it's over the picture and showing, following a finger pulling it down, and `0px` while it's hidden or under the picture. A [control bar](/components/actions#control-bar) gets `expandable` while it's over the picture, so only its first row shows until its tab opens the rest. It returns a function that stops it and puts the bar back.

```ts
import { overlayControls } from "@timmo001/groundwork-ui";

overlayControls(controls, {
  stage: player,
  fullscreen: player,
  stays: () => video.paused,
  pressable: ".tile",
  ignore: "[data-movable]",
});
```

| Option | What it does |
| --- | --- |
| `stage` | What the controls sit over. Defaults to the bar's parent |
| `fullscreen` | What goes full screen when a phone turns on its side, and leaves it when it turns back. Leave it out to keep full screen to the app's own button. Browsers mostly allow full screen only from a tap, so turning may not be enough |
| `hideAfter` | How long the controls stay after the last touch, in milliseconds (`3000`) |
| `stays` | Whether they should stay anyway, such as while paused. They always stay while a menu or popover in them is open, or a control bar's other rows are |
| `pressable` | A selector for more that a press does something on, such as a tile, added to `overlayPressables` |
| `ignore` | A selector for what a drag already moves, where a swipe never starts |
| `handleLabel` | The handle's name (`Show the controls`) |
| `always` | Keeps the controls over the picture at every size, for a picture with nothing around it, such as a dashboard card's (`false`) |

Full screen counts wherever the player is, inside shadow roots included, such as a card on a dashboard that goes full screen itself.

The handle is a `gw-button` with the `gw-overlay-handle` class, and `--gw-overlay-controls-background` sets the bar's and the handle's see-through fill. The controls' own fills, such as a segmented control's track, a select or a control group, are see-through too while the bar is over the picture, so they don't sit on it as dark slabs: the bar sets `--gw-color-surface-lower` to `--gw-overlay-controls-fill`, 45% of `--gw-color-surface-low` by default. A menu, popover, sheet or dialog opened from the bar keeps its solid surface, and the fields in it their solid fill. One that opens while the bar is hidden, such as a help popover from a swipe, still takes presses and scrolls, though the hidden bar lets them through to the picture. In full screen, keep the overlays the player opens inside the element that goes full screen, as [Full screen](/components/overlays#full-screen) explains. The bar and the handle keep the safe margins themselves; the picture under them needs them too, where it has anything to press:

```css
[data-overlay] > .picture {
  padding-inline: var(--gw-safe-inline);
}
```

#### Text over media

A name or a caption over a picture never hides it. On a large tile it sits in a corner, on a dark band that reads over any picture. On a tile too small for that, under 200px wide as a container query on the tile, it shrinks to a small chip on one line in the corner, and fades with the controls when they hide. The picture comes first; a name that matters goes beside or under it instead.

Text along the bottom of a picture, such as a note on a recording, sits just above the controls while they're over it, and moves down when they go:

```css
.note {
  inset-block-end: var(--gw-overlay-controls-height, 0px);
  transition: inset-block-end var(--gw-motion-normal)
    var(--gw-motion-easing-enter);
}
```

#### Zooming a picture

A picture, such as a camera's or a photo's, zooms 25% at a time up to 800%, around the point under the pointer so what's there stays there. Filling its surface is a step of its own when the picture's shape differs from the surface's.

- **Ctrl and the wheel, or a trackpad pinch,** step it in and out. A plain scroll still scrolls the page.
- **Two fingers pinch it,** following the fingers rather than stepping.
- **A drag moves a picture bigger than its surface,** never past its edges. A picture shown whole doesn't move.
- **Buttons and keys step it too:** a zoom readout, such as `200%`, that goes back to the whole picture, with `+`, `-` and `0` where the picture has the focus.
- **A gesture something else owns comes first,** such as a drag that steers a camera, so the zoom steps aside for it.

`zoomPicture(surface, options)` from `@timmo001/groundwork-ui` does all of this, and returns the zoom, with `step`, `to`, `whole`, `set` and `view` for the buttons and keys, and `stop`. `parts` are what scale and move, such as the video. `size` is the picture's own size, for filling a surface of another shape. `onChange` hears each new view, for the app to keep, and `stepsAside` says when a drag, the wheel or a pinch belongs to something else. The surface gets `data-zoomed` while it's zoomed in and `data-movable` while there's room to move it, for its styles:

```ts
import { zoomPicture } from "@timmo001/groundwork-ui";

const zoom = zoomPicture(stage, {
  parts: () => [video],
  size: () => ({ width: video.videoWidth, height: video.videoHeight }),
  onChange: (view) => views.set(camera, view),
  stepsAside: (gesture) => gesture === "drag" && steering,
});

plus.addEventListener("click", () => zoom.step(1));
```

```css
.stage {
  overflow: hidden;
  touch-action: pan-y;
}

.stage[data-zoomed] {
  touch-action: none;
}

.stage[data-movable] {
  cursor: grab;
}
```

The steps underneath, `picturePlace`, `zoomPictureTo`, `zoomPictureStep`, `clampPicture` and `pictureTransform`, are exported too, for an app that holds the view itself.

#### Steering

Something that moves, such as a camera, steers by dragging its picture in a Move [mode](#modes): it turns the way the drag goes, faster the further it's dragged, and stops when it's let go. A line from where it was pressed to the pointer shows the way. The arrow keys steer while they're held, together for a diagonal, and the arrows on a pad do the same while pressed.

- **Still near the start.** Within 6% of full speed nothing moves, so a tap or a wobble doesn't turn it. Full speed is 40% of the picture away, and it's slow at first, for small moves on a long lens.
- **Nothing keeps turning by itself.** Letting go, leaving the window or hiding the page stops it.
- **Something that turns one way at a time** goes whichever way the drag has gone further.

`steerDrag(surface, options)` from `@timmo001/groundwork-ui` does this. `onSteer` hears a pan and a tilt, each from -1 to 1, when they change, at most every `every` milliseconds (`200`), and again every `keepAlive` milliseconds for something that stops unless it's told again. `onStop` hears it stop, and `onLine` the line to draw. `active` says when it steers, such as while Move is on. Pass held arrow keys to its `key`, which says whether it took one. `steerDirection(pan, tilt)` gives the one way to go, and `steerSpeed` a drag's speed along one axis:

```ts
import { steerDirection, steerDrag } from "@timmo001/groundwork-ui";

const steering = steerDrag(stage, {
  active: () => moving,
  ignore: "gw-button, .pad",
  onSteer: (pan, tilt) => camera.move(steerDirection(pan, tilt)),
  onStop: () => camera.stop(),
  onLine: (line) => drawLine(line),
});

stage.addEventListener("keydown", (event) => {
  if (!event.repeat && steering.key(event.key, true)) event.preventDefault();
});
stage.addEventListener("keyup", (event) => steering.key(event.key, false));
```

## References

- Nielsen Norman Group: [Response times: the 3 important limits](https://www.nngroup.com/articles/response-times-3-important-limits/), [Modes in user interfaces](https://www.nngroup.com/articles/modes/)
- WAI-ARIA Authoring Practices: [Developing a keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
- WCAG 2.2: [Character Key Shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html), [Pointer Cancellation](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html)
- GitHub: [Keyboard shortcuts](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts)
- Apple Human Interface Guidelines: [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures), [Playing video](https://developer.apple.com/design/human-interface-guidelines/playing-video)
- MDN: [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using)
