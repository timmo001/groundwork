---
title: The Android shell
description: Connect a web page to Kotlin, discover services, scan QR codes, take photos and speech input, and add shortcuts, notifications and custom requests.
search:
  keywords:
    - '@timmo001/groundwork-mobile'
    - connectMobile
    - ShellActivity
    - groundworkShell
    - allowedOrigins
    - discoverServices
    - scanQr
    - cameraAvailable
    - capture
    - take photo
    - recognizeSpeech
    - speechAvailable
    - saveFile
    - UnifiedPush
    - Live Updates
---

Use `connectMobile` from `@timmo001/groundwork-mobile/view` to run one page in the [Android app](/platforms/phones/android) and as a [PWA](/platforms/phones/pwa). It connects the system WebView to Kotlin through the bridge or uses the supplied `pwa` config outside the shell.

Like the [desktop view](/platforms/desktop/building#main-process-and-view), the page handles events and calls native code. Here it passes Android's dynamic colors to [`pageTheme`](/design/themes/using#on-a-page):

```ts
import { connectMobile } from "@timmo001/groundwork-mobile/view";
import { pageTheme } from "@timmo001/groundwork-tokens/page";

import mobileConfig from "../mobile.config.ts";
import pwaConfig from "../pwa.config.ts";

const page = pageTheme({ key: "my-app", defaultTheme: "base", themes });

const mobile = await connectMobile(mobileConfig, {
  pwa: pwaConfig,
  onShare: (share) => openDraft(share),
  onDeepLink: (url) => route(url),
  onAndroidTheme: (colors) => void page.setAndroidTheme(colors),
});
```

Check `mobile.shell` before calling a shell-only method. Both versions send `gw-share`. On a cold start, the shell opens the deep link directly. If the app is already open, the shell calls `onDeepLink` and sends `gw-deep-link` without reloading.

## What works where

| Feature | In the shell | As a PWA |
| --- | --- | --- |
| `notify` | System notification, or `onNotice` when it can't be shown. It never asks for permission. | Service worker notification once allowed, otherwise `onNotice` |
| `requestNotifications` | Asks to post notifications, from shell 0.12.0 | Asks for the browser's notification permission |
| `subscribePush` | UnifiedPush | Web Push |
| `openExternal` | Browser or app that handles the link | New tab |
| Shares | Android share sheet, with files from shell 0.13.0 | [Share target](/platforms/phones/pwa#shares) |
| Full screen | A video or any element fills the screen, from shell 0.14.0. [Back](/platforms/phones/shell#full-screen) leaves it. | The browser's own full screen |
| `releaseShare` | Forgets [shared files](/platforms/phones/shell#shared-files) | Does nothing |
| Dynamic color | `onAndroidTheme` | None |
| `localNetwork` | Asks for `ACCESS_LOCAL_NETWORK` when Android requires it | Returns `granted`; the browser decides |
| `discoverServices` | mDNS through `NsdManager` or the system picker | Rejects |
| `scanQr` | Native scanner | Rejects. Scan in the page with [`scanPairingLink`](/systems/behavior/pairing). |
| `cameraAvailable` | `true` when a [`capture` input](#taking-a-photo) can open the camera | `true` on a touch-first device with a camera |
| `speechAvailable` | `true` when the phone has a speech prompt | Returns `false` |
| `recognizeSpeech` | The phone's own speech prompt | Rejects |
| `setShortcuts` | Launcher long-press menu and share sheet | Returns `0`. Use the manifest's `shortcuts` for the menu. |
| `pinShortcut` | Asks the launcher to pin a shortcut | Returns `false` |
| `disableShortcuts` | Removes dynamic shortcuts and grays out pinned ones | Does nothing |
| `saveFile` | Saves a file to Downloads | Uses the browser's download |
| `call` | Calls your Kotlin handlers | Rejects |

Both push paths post the same [subscription format](/systems/behavior/notifications#push) to the service.

## Shell options [#options]

An empty `mobile.config.ts` config enables every feature. The build writes the resolved settings as JSON for the shell. For example, to allow an additional origin:

```ts
import { defineMobileConfig } from "@timmo001/groundwork-mobile";

export default defineMobileConfig({ origins: ["https://service.example"] });
```

| Option | Default | Does |
| --- | --- | --- |
| `url` | None | A [hosted page](/platforms/phones/android#bundled-or-hosted) instead of the bundled build. Its origin may use the bridge. |
| `origins` | None | Origins besides the app's own whose pages may use the bridge |
| `shares` | On | Shares from other apps, as `gw-share` |
| `notifications` | On | System notifications from the view and from pushes |
| `push` | On | UnifiedPush, with the embedded FCM distributor where there's no distributor |
| `answerInPlace` | Off | Runs notification actions with a `request` in the background, including inline replies, without opening the app |
| `deepLinks` | On | Deep links and App Links, passed to the view |
| `externalLinks` | On | Links outside the allowed origins open in the browser |
| `externalSchemes` | `mailto`, `tel` | Schemes besides http(s) that open outside the app |
| `back` | On | Back closes the page's open [overlay](/components/overlays#clicks-outside), then steps through its history before leaving the app |
| `downloads` | On | Downloads go to Downloads, with a notification when they finish |
| `media` | On | The camera and microphone, when the page asks and the person allows it |
| `files` | On | The file chooser for `<input type="file">`, or the camera for one with [`capture`](#taking-a-photo) |
| `speech` | On | The phone's speech prompt, for [`recognizeSpeech`](#speech-input) |
| `androidTheme` | On | The phone's dynamic color, passed to the view on start and on every change |
| `systemBars` | On | The status and navigation bar icons follow the page's scheme rather than the phone's dark mode |
| `devTools` | On | WebView debugging through Chrome, in debug builds only |
| `labels` | English | The notification channels' names, the download and saved file notices, and the inline reply and action-failure labels |

## The bridge

The shell injects `groundworkShell` into allowed pages with `WebViewCompat.addWebMessageListener`. Both sides send JSON text with a `type`:

| `type` | From | Carries |
| --- | --- | --- |
| `request` | The view | `id`, `name` and `params` |
| `reply` | The shell | The request's `id`, `ok`, and `value` or `error` |
| `message` | The shell | `name` and `data`, whenever it has news |

`@timmo001/groundwork-mobile/bridge` exports the [schemas](/systems/effect/schema) the view uses to decode replies and messages. The built-in messages are `notice`, `deepLink`, `share` and `androidTheme`.

| Request group | Names |
| --- | --- |
| App and system | `info`, `openExternal`, `notify`, `requestNotifications`, `androidTheme`, `systemBars` |
| Push | `subscribePush`, `unsubscribePush`, `pushState` |
| Pairing | `localNetwork`, `discoverServices`, `scanQr` |
| Camera | `cameraAvailable` |
| Speech | `speechAvailable`, `recognizeSpeech` |
| Launcher | `setShortcuts`, `pinShortcut`, `disableShortcuts` |
| Downloads | `saveFile` |

## The local network, discovery and QR codes

To [pair with a service](/systems/behavior/pairing) on the local network, ask for access, find the service or scan its QR code:

```ts
if ((await mobile.localNetwork()) !== "granted") showWhyItNeedsTheNetwork();

const [found] = await mobile.discoverServices({ type: "_my-service._tcp" });
const service = found?.host ? `http://${found.host}:${found.port}` : undefined;

const text = await mobile.scanQr({ hint: "Scan the code on your computer" });
const link = text === undefined ? undefined : parsePairingLink(text);
```

### Local network permission

On Android 17 and later, apps targeting Android 17 or later need permission for general local network access from both native code and the WebView. Declare `ACCESS_LOCAL_NETWORK` in the app manifest. `localNetwork()` returns `granted`, `denied` or `undeclared` if the declaration is missing. It returns `granted` where Android doesn't require permission.

For a service's web UI over plain HTTP, allow cleartext in the app manifest or network security config. The shell sets neither.

### Find mDNS services

`discoverServices` uses `NsdManager`. Set `mode` to choose a method or let the shell decide:

| Mode | When it's the default | Result |
| --- | --- | --- |
| `browse` | Access is granted or no permission is required | All services resolved within `timeoutMs` (3 seconds by default) |
| `picker` | Android requires permission and the app doesn't have it | The system asks the person to choose one device and grants access to it alone. The list contains that service or is empty. |

With `mode: "browse"`, `discoverServices` fails when local network access is refused or the manifest doesn't declare it. A browse that finds nothing returns an empty list.

The picker is available only when the Android 17 permission rules apply. Each result has `name`, `type`, `hostname`, `host`, `addresses`, `port` and the TXT record as `txt`. `hostname` and `host` can be null. Use `host` in URLs: it prefers IPv4 and puts IPv6 in brackets.

### Scan a QR code

Declare `CAMERA` in the app manifest. `scanQr` opens the CameraX scanner with zxing-cpp and returns the first QR code's text, or `undefined` on cancellation or permission denial. It works without Google Play services, which the WebView's `BarcodeDetector` needs on Android.

## Taking a photo

Add `capture` to a file input to open the camera instead of the file picker. It's the web's own markup, so one page works in the shell, as a PWA and in a mobile browser:

```html
<input type="file" accept="image/*" capture="environment">
```

The photo arrives as the input's file, and `accept="video/*"` records a video the same way. An input that accepts both, anything else or no type in particular keeps the file picker.

Check `cameraAvailable()` and offer a photo only when it's `true`, such as in a [menu on the attach button](/components/menu-button#attach-button):

```ts
if (await mobile.cameraAvailable()) showTakePhoto();
```

In the shell:

- When the app's manifest declares `CAMERA`, the shell asks for it the first time an input wants the camera, not before. Without the declaration, the camera app opens with no prompt.
- Canceling the camera or refusing the permission gives the input no file.
- A phone with no camera or camera app shows the file picker.
- The shell can't tell `capture="user"` from `capture="environment"`, so the camera app picks which way it faces.
- A capture stays in the app's cache for as long as the page that took it might still upload it, and the next capture from a later page clears it.
- `cameraAvailable()` is `true` when `files` is on and the phone has a camera and a camera app. It's `false` in an app built with a shell older than 0.10.0, whose `capture` inputs show the file picker.

Override `captureIntent` to change what the camera is asked for, such as a video's quality, or return `null` to keep the file picker.

Outside the shell, `cameraAvailable()` is `true` on a touch-first device (`pointer: coarse`) with a camera, without asking for permission. It's `false` on a desktop, whose browsers ignore `capture`, and on a page served over plain HTTP, which can't list cameras.

## Speech input

`recognizeSpeech` opens the phone's own speech prompt, such as Google's on a Pixel, and returns what was said. Check `speechAvailable()` first and show a voice button only when it's `true`:

```ts
if (await mobile.speechAvailable()) {
  const text = await mobile.recognizeSpeech({ prompt: "Say your message", language: "en-GB" });

  if (text !== undefined) draft.value = text;
}
```

The app that shows the prompt does the recording, so declare no microphone permission. Both options can be left out: `prompt` is the text on the prompt, and `language` is a BCP 47 tag, the phone's own without one. The shell asks for punctuation and capitals, which the speech app may ignore.

`recognizeSpeech` returns `undefined` when the person cancels or nothing is heard, and rejects with a short reason when recognition fails. `speechAvailable()` is `false` in a PWA, in an app built with a shell older than 0.9.0, on a phone with no speech app and when `speech` is off.

This is the system's speech prompt, not the keyboard's voice typing, which stays on the keyboard's own microphone key.

## Shortcuts

Add shortcuts to the launcher's long-press menu, the home screen or the share sheet's direct row. Use a `url` on an allowed origin or the app's own scheme. `deepLinkUrl` handles each shortcut like any other deep link.

```ts
await mobile.setShortcuts([
  { id: "updates", label: "Updates", url: "my-app://updates", icon: mdiUpdate },
  { id: "office", label: "Office PC", url: "my-app://office", share: true },
]);

const pinned = await mobile.pinShortcut({ id: "logs", label: "Logs", url: "my-app://logs" });

await mobile.disableShortcuts(["office"], "Office PC was removed");
```

| Method | Behavior |
| --- | --- |
| `setShortcuts` | Replace dynamic shortcuts in rank order and return the number published. Most launchers show the first four on a long press and cap the full list, often at 15. |
| `pinShortcut` | Ask the launcher to pin a shortcut. Returns `false` if it can't. Keep `id` stable because the shortcut lasts until the person removes it. |
| `disableShortcuts` | Remove the IDs from the dynamic list. Pinned copies stay gray and show the message when tapped until you publish the same ID again with `setShortcuts` or `pinShortcut`. |

For `icon`, supply an SVG path on a 24-unit grid, such as a Material Design Icon. The shell draws it in `gw_shortcut_foreground` on `gw_shortcut_background`. Override these like the [notification colors](#notification-icon). Without a path, the shortcut uses the app icon.

### Sharing shortcuts

Set `share: true` to appear in the share sheet's direct row. A share sent there includes the ID as `shortcutId`. Android only offers sharing shortcuts the launcher can also show, so list them after the long-press actions.

Point the activity's `android.app.shortcuts` metadata at `res/xml/shortcuts.xml`. Include a `share-target` with the shell's category:

```xml
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
  <share-target android:targetClass="com.example.app.MainActivity">
    <data android:mimeType="text/plain" />
    <category android:name="dev.timmo.groundwork.shell.SHARE_TARGET" />
  </share-target>
</shortcuts>
```

The app's own Kotlin can publish them too, through the activity's `shortcuts`, whose `ids()` lists every dynamic and pinned one.

## Saving files

Use `saveFile` for a file the page creates, such as a CSV export. The shell saves it to Downloads and the browser downloads it directly:

```ts
await mobile.saveFile({ name: "readings.csv", type: "text/csv", contents: csv });
```

Pass text or a `Blob` as `contents`. The shell writes through MediaStore without asking for permission and shows the `fileSaved` label. Android WebView ignores `<a download>` on `blob:` and `data:` URLs.

## The app's own requests

Add handlers in your Kotlin module alongside the [synced shell](/workflow/sync). Call each by name with a schema for its reply:

```ts
import { Schema } from "effect";

const level = await mobile.call("battery", Schema.Number);
```

Messages with names the shell doesn't use go to `onMessage`. Decode their JSON data with your own schema.

## The Kotlin side

Add the Gradle library module `packages/mobile/android/shell` (Android 14 and up) as a dependency. Subclass `ShellActivity` in the app module to keep changes out of the synced copy:

```kotlin
class MainActivity : ShellActivity() {
  override fun onBridgeReady(bridge: Bridge) {
    bridge.handle("battery") { _, reply ->
      reply.ok(getSystemService(BatteryManager::class.java)
        .getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY))
    }
  }
}
```

`bridge.send(name, data)` queues messages until the page connects. Registering a handler under an existing name replaces it. `bridge.remove(name)` removes it. Override hooks such as `startUrl`, `allowedOrigins`, `createWebView`, `deepLinkUrl` and `openExternal` as needed.

### Change origins after pairing

The WebView reads `allowedOrigins()` only when the shell injects the bridge. After pairing with a new service, call `refreshOrigins(url)` to inject it again and load `url` (default `startUrl`):

```kotlin
override val startUrl get() = paired?.url ?: super.startUrl
override fun allowedOrigins() = super.allowedOrigins() + listOfNotNull(paired?.origin)

fun onPaired(service: Service) {
  paired = service
  refreshOrigins()
}
```

An origin is a scheme, host and port, such as `http://192.168.1.5:9170`, with IPv6 hosts in brackets.

### Assets and permissions

The [template build](/platforms/phones/android#build-and-run) writes `mobile.config.ts` as JSON to `assets/groundwork/mobile.config.json` and the web build to `assets/web/`. The shell serves it at `https://appassets.androidplatform.net`, and a page opened at its own path, such as by a deep link with the app closed, gets `index.html`. In debug builds the manifest's `groundwork.devUrl` can point to a dev server instead.

| Manifest | Declarations |
| --- | --- |
| App | Activity, deep link and App Link intent filters, camera or microphone for the page, camera for `scanQr` and `ACCESS_LOCAL_NETWORK` for the local network, as needed |
| Shell | Internet, notifications and promoted notifications, the speech prompt and camera app queries, the capture file provider, scanner activity, `ShellPushService` and `PushActionReceiver` |

A page that uses the microphone needs `MODIFY_AUDIO_SETTINGS` declared as well as `RECORD_AUDIO`, or the WebView won't record. Android never asks for the first.

Your handlers can use `withPermission`, `withNotificationPermission`, `withLocalNetwork`, `scanQr`, `cameraAvailable`, `speechAvailable`, `recognizeSpeech` and `declares` too.

From shell 0.12.0, `permissionState(permission)` says where a permission stands, to show before asking: `granted`, `denied` once the person refused it, or `default` when not yet asked.

### Dark mode and safe areas

The WebView passes the theme's `isLightTheme` to the page as `prefers-color-scheme` so the page follows the phone's dark mode. The WebView doesn't darken it again.

The status and navigation bar icons follow the page rather than the phone. `connectMobile` reads `color-scheme` on `<html>`, which each Groundwork theme sets for the mode in use, and sends `systemBars` with `light` or `dark` on connecting and whenever a theme or mode switch changes it. A `color-scheme` that allows both follows the system. The shell then gives the bars dark icons over a light page and light ones over a dark page. Override `setSystemBars` to style the bars another way, or turn `systemBars` off to leave them following the phone.

The shell draws under the status bar, cutout and navigation bar. Only the keyboard resizes the page. Set `viewport-fit=cover` in the viewport meta tag so the WebView fills in `env(safe-area-inset-*)`. Extend [`gw-app-bar`](/components/app-bar) under the status bar and pad the sides and bottom with the remaining [safe area insets](/platforms/phones/android#safe-areas), as in the template's `index.css`.

### Full screen

From shell 0.14.0, a video's full screen button and `requestFullscreen()` on any element fill the phone's screen, with the status and navigation bars hidden; a swipe from the edge shows them for a moment. Back closes the page's open [overlay](/components/overlays#clicks-outside) first, then leaves full screen, then steps through history. With `back` off, Back just leaves full screen. There's nothing to turn on. A page that cancels `gw-close-request` to step through its own history should leave it alone while `document.fullscreenElement` is set, or Back changes the page behind instead. To do it another way, override `onShowCustomView` and `onHideCustomView` on `ShellChromeClient`.

A video with no `poster` is clear until it plays, without the gray play picture a WebView puts there. Give a bare `<video>` a dark `background` so its controls stand out.

### Splash screen

The splash screen and the window behind the page use `gw_splash_background`. Override it with a color of the same name in the app's `values` and `values-night`.

## Background requests and widgets

The shell has these for [home screen widgets](/platforms/phones/widgets) and other work done without the page, from shell 0.11.0:

- `ShellHttp.request(context, service, path)` makes a signed-in request from Kotlin. It sends the headers push stored for `service`, and the WebView's cookies when there's no `Authorization` or `Cookie` header. It never sends them to another origin or follows a redirect: a 401, a 403 or a redirect is `SignedOut`. Pass `method`, `headers` to add to the stored ones, `body` and the connect and read timeouts, 5 and 10 seconds by default. It blocks, with no limit on the whole request, so call it off the main thread and set your own.
- `ShellIntents.openAppPendingIntent(context, link)` opens a page of the app, as notifications, tiles and shortcuts do. `openApp` gives the `Intent`. A link opened while the app shows a sign-in or error page loads at once.
- `ShellTheme` keeps the page's colors for widgets. `connectMobile` sends them through `widgetTheme` when the theme or mode changes, with nothing for the app to call.

## Shares, tiles, Live Updates and push

### Receive a share

Give the activity an intent filter for `ACTION_SEND`. For text and links alone, `text/plain` is enough. To take files too, use `*/*` and add `ACTION_SEND_MULTIPLE`, from shell 0.13.0:

```xml
<intent-filter>
  <action android:name="android.intent.action.SEND" />
  <action android:name="android.intent.action.SEND_MULTIPLE" />
  <category android:name="android.intent.category.DEFAULT" />
  <data android:mimeType="*/*" />
</intent-filter>
```

To take files through a [sharing shortcut](#shortcuts) too, give its `share-target` the same `*/*`.

The `share` message and `gw-share` event carry a link as `url`, other text as `text`, the subject as `title`, the sharing shortcut ID as `shortcutId` and any files as `files`. Each is left out when the share doesn't have it.

A share of text alone arrives at once. One with files arrives when the sending app has said their names, sizes and types, or after 5 seconds: a file it hasn't described by then is named after its address, has no `size` and takes its type from the share or the name. Shares arrive in the order they came. Reopening the app from Recents doesn't send its old share again.

### Read shared files [#shared-files]

Each `SharedFile` in `files` has an `id`, a `name`, a MIME `type`, a `url` and, when the sending app says, a `size` in bytes. The name comes from that app, so set it as text, never as HTML.

The shell reads nothing until the page asks. Read a file with a plain `fetch`, then release it:

```ts
onShare: async ({ files = [] }) => {
  for (const file of files) {
    // Leave a large file unread
    if (file.size !== undefined && file.size > limit) continue;

    const response = await fetch(file.url);

    if (response.ok) await upload(file.name, await response.blob());
  }

  await mobile.releaseShare(files.map((file) => file.id));
},
```

An address works until `releaseShare`, for 30 minutes at most, while the app's activity lives. The shell keeps the newest 128 files. A released or expired address answers `404`, and a file the sending app no longer lets the shell read, such as a deleted one, answers `410`.

Only [allowed origins](/platforms/phones/shell#options) can read a file:

- A bundled page asks its own origin, so WebView sends no `Origin` header and the shell goes by the `Referer`. A page that sends no referrer, such as with `Referrer-Policy: no-referrer`, gets `403`.
- A service worker must leave this address alone. One that answers it with `respondWith(fetch(event.request))` skips the shell, and the request fails. The [PWA worker](/platforms/phones/pwa) only answers its own origin's requests, so it's safe unless one of your routes matches the address.
- A page with a `Content-Security-Policy` that has `connect-src` needs `https://appassets.androidplatform.net` in it, and `img-src` needs it too if the page shows the address in an `<img>`.
- Every answer carries `Content-Security-Policy: sandbox; default-src 'none'`, so a shared HTML or SVG file opened as a page can't run as your app.

The shell only takes `content://` files from other apps. It drops `file://` addresses, other schemes and the app's own providers.

### Quick Settings tiles

Declare a service extending `ShellTileService` with the `BIND_QUICK_SETTINGS_TILE` permission, a label, an icon and `groundwork.tileLink` metadata for the page to open. Override `onClick` to act without opening the app. Keep to two tiles at most.

### Notification icon

Android tints the white Groundwork mark in `gw_notification_icon`. `gw_notification_color` has light and dark values. Override either with a drawable or color of the same name in the app. Put the dark color in `values-night`.

### Live Updates

An `ongoing` payload updates one notification per `id` until `done`, or removes it immediately when `cancel` is true. On Android 16 and later, the shell uses `ProgressStyle` and requests promotion to a Live Update. Earlier versions show an ongoing notification with a progress bar. Set `started` for a timer the system updates without another push.

For multiple services, call `Notifications.showOngoing` with a distinct `id` per service. Pass the service name as `subText` to show it beside the app name.

### Push notifications

`subscribePush` asks for notification permission, fetches the service's VAPID key and registers with UnifiedPush under the service URL. The embedded FCM distributor takes over if the phone has no distributor app. The endpoint and keys go to `push/subscriptions` as the [push contract](/systems/behavior/notifications#push) describes. Subscribing again keeps `pushState` at `subscribed` while the new endpoint arrives. When the service's VAPID key has changed, subscribing again replaces the old registration, which can't receive pushes any more. `pushState` is `denied` when the notification prompt was refused or dismissed, or when notifications were turned off after subscribing.

A relative `link` in a push, or in one of its actions, is relative to the folder of the app's start page.

For a regular `PushPayload`, the notification shows up to three `actions` as buttons. With `answerInPlace` enabled in `mobile.config.ts`, an action carrying a `request` posts to the service in the background through `PushActionReceiver` without opening the app, and one carrying `reply` attaches an inline `RemoteInput` field merged into the JSON body. Requests are restricted to the service's own origin and reuse the subscription's stored headers, falling back to WebView cookies only when no `Authorization` or `Cookie` header is stored. A 2xx response clears the notification; any failure, or a redirect such as to a sign-in page, re-posts it with the `answerFailed` label and tap link so an answer is never silently lost. When `answerInPlace` is off, actions fall back to opening their `link` or the payload's `link`. A `PushClose` cancels the notifications and ongoing work with its tags, as [Taking notifications back](/systems/behavior/notifications#taking-notifications-back) describes. With `expires`, Android takes the notification or Live Update away at that time, and a push that arrives after it shows nothing and cancels what's showing under its tag or ongoing `id`. When you call `Notifications.showOngoing` yourself, pass `expires` for the same.

With `image`, the notification appears immediately and updates quietly once the large picture loads. The shell fetches the picture with the WebView's cookies and the subscription's headers. Relative image URLs resolve against the service URL.

#### Send actions with the app's own client

An app that keeps its own client and sign-in, rather than headers stored with the subscription, can send in-place actions itself. Set `Push.actionSender` in `Application.onCreate`, so it's in place before any push arrives. Here `api` stands for the app's own client:

```kotlin
class App : Application() {
  override fun onCreate() {
    super.onCreate()
    Push.actionSender = Push.ActionSender { _, service, method, path, bodyJson ->
      val base = URL(service)
      val target = URL(base, path)
      require(target.protocol == base.protocol && target.authority == base.authority) {
        "Cross-origin action refused"
      }
      val response = api.send(method, target, bodyJson)
      response.status to response.text
    }
  }
}
```

The sender runs on the shell's push I/O thread, so it can block on the request. The shell still refuses methods other than `POST`, `PUT` and `DELETE` and passes the method in upper case, but keeping requests on the service's own origin is the sender's job, since it sends with its own client. Its result works as the shell's own: a 2xx status clears the notification, anything else or a thrown exception shows the `answerFailed` notification. Leave it unset to keep the shell's sender.
