---
title: Status and notifications
description: Choose where to show an outcome, announce an installed update and send push notifications to phones.
search:
  keywords:
    - What's new
    - changelog
    - whatsNew
    - Web Push
    - UnifiedPush
    - VAPID
    - PushPayload
    - PushClose
    - Live Update
    - quiet hours
    - toast
---

Show the result of an action where it happened. Send a notification when someone needs to act or check something, and link directly to the page with the details.

## Status

| What happened | Where to show it |
| --- | --- |
| Someone ran an action | On the [action button](/components/button#action-button) (`gw-action-button`), in a [popover](/components/popover) from it or on the page |
| The whole app changed state | In a slim [bar](/components/banner) |
| Something needs attention | In the [notification center](/components/notifications) |
| A background run succeeded | Nowhere |

Avoid [toasts](/components/toast). Never put an action in one.

Use one source of status per system, such as `dot updates status --json` for updates. The bar widget, OpenCode footer, [CLI](/systems/behavior/clis-and-agents) and [panel](/platforms/desktop/panels) all read it so their counts agree. The bar counts only what needs attention and hides during quiet hours.

## Notifications

Use the notification center for things the person caused, needs to decide or owns. Examples include a restart after their update, an update to install, a device the app found or a failed sign-in. Keep startup steps, logs and background job details out.

The app chooses how prominently to show each notification:

| Level | Where it appears | When it goes away |
| --- | --- | --- |
| Alert | In the center and beside the notifications entry, with the same card and actions | Acting on it or hiding it clears the alert. A hidden card stays in the center and alerts again only when its state changes. |
| Passive | Only in the center | The underlying condition clears or the person dismisses their own notification. |

Hiding and dismissing are different. System notifications clear themselves, so a pending restart disappears after the restart. People dismiss their own notifications.

Group related events in one card. List everything waiting for a restart together, or show “3 devices discovered”. Send [decisions](/workflow/presenting/messages#decision) to the Plannotator Inbox and [reviews](/workflow/presenting/messages#sign-off) through Plannotator rather than GitHub.

## What's new

An update **available to install** is a [notification](#notifications). Once it's **installed**, show What's new from the [release notes](/workflow/conventions/release-notes).

| App | After an update | Open it again |
| --- | --- | --- |
| Web app | Put a tip at the top of the home page: an [alert](/components/status#alert) with the version, summary, **See what's new** and **Dismiss**. Show a dot on the help menu entry until opened. | **What's new** in Help or About |
| TUI | Open the [What's new dialog](/platforms/terminal/components#release-notes) when idle on the first screen. Never open it over a command given on the command line. | Menu and help |
| CLI | Print one line on stderr, only on a terminal and never with `--json`: `Updated to 0.64.0: <summary>. Run "tool changelog" for what's new.` | `tool changelog`, with `--json` for agents |

### Decide which releases to show

Use `whatsNew` from `@timmo001/groundwork-tokens/changelog` with the running version, the last version seen and the available releases. It returns the releases to show, how many more there are and the version to save.

- On a new install, mark the running version as seen without opening anything. Skip prereleases and development builds.
- Fetch notes only when the running version is newer than the one seen. Use `githubReleases` directly for GitHub releases. If the repository doesn't cut releases, use `docsReleases` for the docs site's changelog, through the app's server on the web.
- Show each release once. Include skipped versions up to the running version, newest first, with a default limit of five. Link to the rest in the site's changelog. Wait for the app to be idle before opening anything automatically.
- Save the version after showing or dismissing the notes. If offline and no notes are available, show nothing and leave the saved version alone so the next start tries again.

Web apps use [`getStorage()`](/systems/effect/lit#storage) with `<app>:whats-new:seen`. TUIs and CLIs use a file under `$XDG_STATE_HOME/<app>/` through `@timmo001/groundwork-tokens/changelog-seen`.

## Push

Use one push format to reach phones while the app is closed. The [PWA](/platforms/phones/pwa#push) and [Android shell](/platforms/phones/shell) share the subscription and payload formats in `@timmo001/groundwork-pwa/push`.

| Route | Contract |
| --- | --- |
| `GET push/vapid-key` | Return `{ publicKey }`, the service's VAPID public key. |
| `POST push/subscriptions` | Store a `PushSubscription`: `endpoint`, `keys` (`p256dh`, `auth`) and `client` (`id`, `name`, `platform`). Replace the previous subscription for that client. |
| `DELETE push/subscriptions` | Remove the subscription identified by `{ endpoint }`. |

The PWA subscribes with the VAPID key through its service worker's `pushManager`. The shell registers with UnifiedPush, falling back to the embedded FCM distributor. Both post their subscription to the same route.

Use a Web Push library and the service's VAPID keys to encrypt and send each `PushPayload` to the browser's push service or a UnifiedPush endpoint. Drop subscriptions whose endpoints return `404` or `410`.

### Payload fields

Only `title` is required. `decodePushPayload` returns `undefined` for invalid payloads so the web client can skip them.

| Optional fields | What they control |
| --- | --- |
| `body`, `tone` | Supporting text and the notification's tone |
| `link`, `actions` | The page a tap opens, relative to the app's scope, and buttons with a `title` plus a `link`, a background `request` (`path`, optional `method` and `body`), or an inline `reply` (`placeholder`, `field`) |
| `image` | A large picture, relative to the scope and fetched with the app's sign-in |
| `tag` | Replace the previous notification with the same tag. The new one alerts again unless it's `passive` |
| `level` | `alert` or `passive`, as in [Notifications](#notifications) |
| `ongoing` | Update one notification as work progresses, or clear it with `cancel: true` |
| `expires` | When the notification stops being useful, in Unix milliseconds. The shell takes it away then, and the PWA ignores it |
| `data` | The app's own string values, keyed by name |

For ongoing work, send `id` and `status` in `ongoing`. Each push with that ID updates the same notification until `done` is true, or removes it immediately when `cancel` is true. Include `progress` as `{ value, max }` or `started` in Unix milliseconds when known. Android shows a running timer from `started`, while a browser shows the start time. Android 16 shows a Live Update and earlier versions show a regular ongoing notification.

Actions with `request` (and optional `reply`) run in the background on Android when the app opts into `answerInPlace` in `mobile.config.ts`. On the web, or when `answerInPlace` is off, tapping an action falls back to its `link` and then the payload's `link`.

### Taking notifications back

A notification goes once what it's about no longer needs the person, such as a question answered on another device. Send a `PushClose`, `{ close: [...tags] }`, and the PWA and the shell remove each notification showing with one of those tags. It shows nothing of its own, and a client that doesn't know it ignores it. `decodePushClose` reads one. Keep track of the tags each client was sent, so a close goes out even when the item went while the service was down.

A close also removes ongoing work whose `id` is one of the tags. When you know ahead how long something matters, send `expires` too: the shell takes the notification or ongoing work away then, and a push that arrives already expired shows nothing and removes what's showing under its tag or ongoing `id`. A browser can't time a notification out, so the PWA ignores `expires`.

A browser makes every push show something, and shows its own "updated in the background" notice for a close that leaves none of the app's notifications on screen. Send closes to the shell's subscriptions (`platform: "android"`), and to a PWA's only where that notice is acceptable.
