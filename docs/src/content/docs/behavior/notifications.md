---
title: Status and notifications
description: How an app shows status, tells people it needs them, says what changed and reaches phones.
---

## Status

- One status source per system, as `dot updates status --json` is for updates. The bar widget, the OpenCode footer, the CLI and the panel all read it, so each shows the same counts.
- The bar counts what needs you, and hides in quiet hours.
- Avoid toasts. Show an outcome where it happened (the button, such as a [`gw-action-button`](/components/button#action-button), a popover from it, or the page), app-wide state in a slim bar, and anything that needs you as a notification. A toast never has an action. Nothing for green runs.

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
| Web app | A tip at the top of the home page: an [alert](/components/status#alert) with the version, the summary, See what's new and Dismiss. The help menu's What's new entry has a dot until it's opened | The What's new entry |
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
