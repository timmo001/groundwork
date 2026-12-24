# android-app template

A starting point for an Android app: the web page in Groundwork's Kotlin shell from `packages/mobile/android/shell`, with `@timmo001/groundwork-mobile` on the page side. It's also Groundwork's Android demo, with a page for each thing the shell does and Groundwork's [sample app](https://groundwork.timmo.dev/templates/app) as one of them. `mise run demo:android` builds it and opens it on a running emulator (`mise run android:emulator`), from the repository root.

```sh
bun run build                          # build the page into android/app/src/main/assets/
cd android && gradle :app:installDebug # build the app and install it on a phone or emulator
```

## The demo

| Page                    | What to try                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| Notifications           | Buttons and replies, Live Updates, expiring and taking back, push                                            |
| Camera, voice and files | Photos and video, the live camera and microphone, QR codes, speech, picking and saving                       |
| Links and sharing       | What opened the app, links out, shortcuts, the quick settings tile                                           |
| Widgets                 | Adding the two widgets, what each shows and its setup, every state, the app's theme                          |
| Look and feel           | The phone's colors, system bars, full screen, Back with a sheet, dialog and menu, the icon and splash screen |
| Network                 | Local network access, finding devices, pairing, a page from a server                                         |
| Sample app              | `gw-demo-app`                                                                                                |
| Permissions             | Each permission, asking for it and Android's settings                                                        |
| This phone              | Versions, the app's own requests, its build settings, the docs                                               |

The pages are `gw-demo-android` from `@timmo001/groundwork-demo/android`. Everything works on the phone alone except a few cards that need a server:

```sh
bun run serve                  # the demo's server, on port 7371
adb reverse tcp:7371 tcp:7371  # reach it from the phone
```

Then set `http://localhost:7371/` on the Network, Notifications or Camera page.

## Start your own app

Copy the folder, rename `android-app` in `package.json`, and in `android/` change the `namespace`, `applicationId`, app name, deep link scheme and package of `MainActivity`. Point `settings.gradle.kts` at the synced copy of the shell in your app.

Swap the icon: `mipmap-anydpi/ic_launcher.xml` is an adaptive icon whose colors in `values/colors.xml` and `values-night/colors.xml` follow light and dark mode, and `drawable/ic_mark.xml` is the tile's. `gw_splash_background` in the same two files is the splash screen's color. Add `gw_notification_icon` and `gw_notification_color` to replace the shell's notification icon and its accent.

Then take the demo out:

1. Delete `DemoBridge.kt`, and the `onBridgeReady` override in `MainActivity.kt` with its imports.
2. Delete `android/app/src/main/res/xml/network_security_config.xml`.
3. In `AndroidManifest.xml`, delete `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `android:name` and `android:networkSecurityConfig`. Keep both audio permissions if your page records.
4. In `mobile.config.ts`, delete `answerInPlace` and `origins`.
5. Delete `src/serve.ts`, the `.gitignore` beside `package.json`, the `serve` script, and the `@effect/platform-node`, `@timmo001/groundwork-pwa`, `web-push` and `@types/web-push` dependencies.
6. In `src/index.html`, replace `gw-demo-android` with your own view, under a `gw-app-bar` that holds the theme picker in its `actions` slot and keeps clear of the status bar. In `src/index.ts`, delete the `@timmo001/groundwork-demo` imports and everything that uses `demo`. Drop the `@timmo001/groundwork-demo` dependency.
7. Delete the sample widgets: `Samples.kt` and `SampleWidgets.kt`, their receivers, setup activities and `SampleStates` in `AndroidManifest.xml`, the `widget_*` files under `android/app/src/main/res/` and the `widget_*` strings. An app with no widgets of its own also drops `:widgets` from `android/settings.gradle.kts` and `android/app/build.gradle.kts`.

The tile, the share filter and the deep link scheme stay. Change the tile's `groundwork.tileLink` to a page of yours.

## How it fits together

- `mobile.config.ts` turns the shell's pieces on and off; the build writes it to the assets as JSON for the shell.
- `src/build.ts` bundles the page into the app's assets with the theme boot script inlined. The shell serves them at `https://appassets.androidplatform.net`, so the page is a secure context with no server. A page opened at its own path gets `index.html`.
- `src/index.ts` connects with `connectMobile` and offers the phone's dynamic color in the theme picker. Outside the shell the same page runs as a plain web page.
- `MainActivity.kt` extends `ShellActivity`. Add your app's own requests in `onBridgeReady`, or override any `open` member to change what the shell does.
- `AndroidManifest.xml` declares the share and deep link intent filters, a quick settings tile through `ShellTileService`, the camera, and the local network for Android 17.
- An app that uses the microphone in its page declares `MODIFY_AUDIO_SETTINGS` as well as `RECORD_AUDIO`.
- Release builds are signed when the `ANDROID_KEYSTORE_FILE`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` variables are set, and take their version from `APP_VERSION`. `fdroid/` holds the F-Droid repository's config and the app's listing, which the release workflow adds to the F-Droid repository on R2. See [Releases](https://groundwork.timmo.dev/platforms/phones/android#releases).
- Debug builds load `GROUNDWORK_DEV_URL` instead of the bundled page when it's set, such as a dev server reached through `adb reverse`.
