/**
 * The view half of `@timmo001/groundwork-mobile`: connects the page to the
 * Android shell over the bridge the shell injects, and falls back to the
 * PWA floor's web APIs without one, so one app runs in both. Shares arrive
 * as `gw-share` and deep links as `gw-deep-link` either way.
 *
 *   import mobileConfig from "../mobile.config.ts";
 *   import pwaConfig from "../pwa.config.ts";
 *
 *   const mobile = await connectMobile(mobileConfig, {
 *     pwa: pwaConfig,
 *     onShare: (share) => openDraft(share),
 *     onAndroidTheme: (colors) => void page.setAndroidTheme(colors),
 *   });
 *
 *   // The app's own request, answered by its own Kotlin handler
 *   const battery = await mobile.call("battery", Schema.Number);
 */
import {
  connectPwa,
  pushState,
  subscribePush,
  unsubscribePush,
  type Pwa,
  type PwaConfig,
} from "@timmo001/groundwork-pwa/view";
import type { PushNotificationOptions } from "@timmo001/groundwork-pwa/worker";
import { Option, Schema } from "effect";

import {
  AndroidThemeMessage,
  bridgeObjectName,
  decodeIncomingText,
  DeepLink,
  mobileRequests,
  Notice,
  ShellShare,
  Shortcut,
  type PageScheme,
  type BridgeMessage,
  type DiscoveredService,
  type DiscoveryMode,
  type LocalNetworkState,
  type ShellInfo,
  type ShellPushState,
  type NotificationAccess,
} from "./bridge.ts";
import {
  resolveConfig,
  type MobileConfig,
  type ResolvedMobileConfig,
} from "./config.ts";
import { readWidgetTheme, type WidgetTheme } from "./widget-theme.ts";

export * from "./bridge.ts";

export * from "./config.ts";

/** The object `WebViewCompat.addWebMessageListener` injects. */
export interface ShellObject {
  readonly postMessage: (text: string) => void;
  onmessage: ((event: { readonly data: string }) => void) | null;
}

declare global {
  var groundworkShell: ShellObject | undefined;
}

/** Where the app subscribes to a service's pushes, in the shell or as a PWA. */
export interface MobilePushOptions {
  readonly service: string;
  readonly client: {
    readonly id: string;
    readonly name: string;
    readonly platform: "web" | "android";
  };
  readonly headers?: Readonly<Record<string, string>>;
}

/** What `connectMobile` sets up. */
export interface ConnectMobileOptions {
  /** The PWA config, for the floor's service worker, install and share target. */
  readonly pwa?: PwaConfig;
  /**
   * Called with each share, from the shell or the share target, with the
   * sharing shortcut's id when it was sent to one.
   */
  readonly onShare?: (share: ShellShare) => void;
  /** Called with each deep link the shell opens the app with. */
  readonly onDeepLink?: (url: string) => void;
  /**
   * Called with the phone's dynamic color once connected and on every
   * change, or `null` where there's none. Pass it to `pageTheme`'s
   * `setAndroidTheme`.
   */
  readonly onAndroidTheme?: (colors: AndroidThemeMessage["colors"]) => void;
  /** Called with a notice the shell sends, or one that can't be a notification. */
  readonly onNotice?: (notice: Notice) => void;
  /**
   * Called with each message the app's own Kotlin sends, by name, with its
   * JSON data for the app to parse with its own schema.
   */
  readonly onMessage?: (name: string, data: Schema.Json) => void;
}

/** The page's connection, to the shell or the PWA floor. */
export interface Mobile {
  /** True inside the Android shell, false as a PWA or in a browser. */
  readonly shell: boolean;
  readonly config: ResolvedMobileConfig;
  /** What the shell reports, or `undefined` outside it. */
  readonly info: ShellInfo | undefined;
  /** The PWA connection, when the app runs without the shell. */
  readonly pwa: Pwa | undefined;
  /**
   * Calls one of the app's own Kotlin handlers and reads the reply with
   * `reply`. Rejects outside the shell, or when the handler fails.
   */
  readonly call: <S extends Schema.ConstraintDecoder<unknown>>(
    name: string,
    reply: S,
    params?: Schema.Json,
  ) => Promise<S["Type"]>;
  /** Opens a URL in the browser or the app that handles it. */
  readonly openExternal: (url: string) => Promise<void>;
  /** A system notification, or `onNotice` where there can't be one. */
  readonly notify: (notice: Notice) => Promise<void>;
  /**
   * Asks to post notifications when the person hasn't allowed them, which
   * `notify` never does: the shell's prompt, or the browser's outside it.
   * `denied` too when the config turns notifications off. Call it from a
   * press, as browsers need.
   */
  readonly requestNotifications: () => Promise<NotificationAccess>;
  /**
   * Forgets shared files by their `id`, once read. Does nothing outside the
   * shell, or in one older than shared files.
   */
  readonly releaseShare: (ids: readonly string[]) => Promise<void>;
  /** Subscribes to a service's pushes: UnifiedPush in the shell, Web Push outside. */
  readonly subscribePush: (
    options: MobilePushOptions,
  ) => Promise<ShellPushState>;
  readonly unsubscribePush: (options: MobilePushOptions) => Promise<void>;
  readonly pushState: () => Promise<ShellPushState>;
  /**
   * Asks for local network access where Android gates it. Always `granted`
   * outside the shell, where the browser decides.
   */
  readonly localNetwork: () => Promise<LocalNetworkState>;
  /**
   * Finds mDNS services of `type`, such as `_http._tcp`, for
   * `timeoutMs` (3 seconds by default) when it browses. Rejects outside the shell.
   */
  readonly discoverServices: (options: {
    readonly type: string;
    readonly mode?: DiscoveryMode;
    readonly timeoutMs?: number;
  }) => Promise<readonly DiscoveredService[]>;
  /**
   * Scans a QR code with the shell's scanner, which needs no Google Play
   * services: its text, or `undefined` when the person cancels. Rejects
   * outside the shell, where `scanPairingLink` scans in the page.
   */
  readonly scanQr: (options?: {
    readonly hint?: string;
  }) => Promise<string | undefined>;
  /**
   * True when a file input with `capture`, such as
   * `<input type="file" accept="image/*" capture="environment">`, opens the
   * camera. In the shell, on a phone with a camera and a camera app, unless
   * the config turns `files` off; false in a shell older than the request.
   * Outside it, on a touch-first device with a camera, since desktop
   * browsers ignore `capture`.
   */
  readonly cameraAvailable: () => Promise<boolean>;
  /**
   * True when `recognizeSpeech` can open a speech prompt. False outside the
   * shell, in a shell older than the request, on a phone without a speech
   * app and when the config turns `speech` off.
   */
  readonly speechAvailable: () => Promise<boolean>;
  /**
   * Opens the phone's own speech prompt, which needs no microphone
   * permission: what was said, or `undefined` when the person cancels or
   * nothing is heard. `language` is a BCP 47 tag such as `en-GB`, the
   * phone's own when left out. Rejects outside the shell.
   */
  readonly recognizeSpeech: (options?: {
    readonly prompt?: string;
    readonly language?: string;
  }) => Promise<string | undefined>;
  /**
   * Replaces the dynamic shortcuts with these, in order, and answers how
   * many the launcher took. Answers 0 outside the shell, where the PWA
   * manifest's `shortcuts` give the long-press menu.
   */
  readonly setShortcuts: (shortcuts: readonly Shortcut[]) => Promise<number>;
  /**
   * Asks the launcher to pin a shortcut to the home screen. False where it
   * can't, and outside the shell.
   */
  readonly pinShortcut: (shortcut: Shortcut) => Promise<boolean>;
  /**
   * Removes the shortcuts with these ids. Pinned ones stay, grayed out,
   * showing `message` when tapped. Does nothing outside the shell.
   */
  readonly disableShortcuts: (
    ids: readonly string[],
    message?: string,
  ) => Promise<void>;
  /**
   * Saves a file the page made, such as an export: to the phone's Downloads
   * in the shell, through the browser's download outside it.
   */
  readonly saveFile: (file: SavedFile) => Promise<void>;
}

/** A file for `saveFile`: its name, its type and what's in it. */
export interface SavedFile {
  readonly name: string;
  readonly type: string;
  readonly contents: string | Blob;
}

const blobOf = ({ type, contents }: SavedFile) =>
  contents instanceof Blob ? contents : new Blob([contents], { type });

/** Saves a file through the browser's download. */
const downloadFile = (file: SavedFile) => {
  const url = URL.createObjectURL(blobOf(file));
  const link = document.createElement("a");

  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
};

const decodeText = Schema.decodeUnknownOption(Schema.String);

/** A blob's bytes in base64, for the bridge's JSON. */
const base64Of = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    // readAsDataURL gives data:<type>;base64,<data>
    reader.addEventListener("load", () => {
      const url = Option.getOrElse(decodeText(reader.result), () => "");

      resolve(url.split(",")[1] ?? "");
    });
    reader.addEventListener("error", () =>
      reject(reader.error ?? new Error("Couldn't read the file")),
    );
    reader.readAsDataURL(blob);
  });

interface Waiting {
  readonly resolve: (value: Schema.Json) => void;
  readonly reject: (error: Error) => void;
}

/** The `discoverServices` request's params; a type so it stays JSON. */
type DiscoveryParams = {
  type: string;
  mode?: DiscoveryMode;
  timeoutMs?: number;
};

/** The `scanQr` request's params. */
type ScanParams = { hint?: string };

/** The `recognizeSpeech` request's params. */
type SpeechParams = { prompt?: string; language?: string };

/** The error `Bridge.kt` replies with when the shell has no handler for `name`. */
const unknownRequest = (name: string) =>
  `The shell has no request named ${name}`;

const read = <S extends Schema.ConstraintDecoder<unknown>>(
  schema: S,
  value: Schema.Json,
): S["Type"] | undefined =>
  Option.getOrUndefined(Schema.decodeUnknownOption(schema)(value));

const noticeJson = Schema.encodeSync(Schema.toCodecJson(Notice));

const shortcutJson = Schema.encodeSync(Schema.toCodecJson(Shortcut));

/** The `disableShortcuts` request's params. */
type DisableParams = { ids: string[]; message?: string };

const pushParams = ({ service, client, headers = {} }: MobilePushOptions) => ({
  service,
  client: { id: client.id, name: client.name, platform: client.platform },
  headers: { ...headers },
});

/**
 * The page's scheme from `<html>`'s `color-scheme`, which each Groundwork
 * theme sets for the mode in use. One that allows both follows the system.
 */
const pageScheme = (system: MediaQueryList): PageScheme => {
  const schemes = getComputedStyle(document.documentElement).colorScheme;
  const light = /\blight\b/.test(schemes);
  const dark = /\bdark\b/.test(schemes);

  if (light !== dark) return light ? "light" : "dark";

  return system.matches ? "dark" : "light";
};

/**
 * Calls `check` now and on every change that can restyle the page: a theme or
 * mode switch on `<html>`, a theme's `<style>` replaced in `<head>`, a late
 * stylesheet, or the system's dark mode and contrast.
 */
const followTheme = (check: (system: MediaQueryList) => void) => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const run = () => check(system);
  const observer = new MutationObserver(run);

  observer.observe(document.documentElement, { attributes: true });
  observer.observe(document.head, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  system.addEventListener("change", run);
  matchMedia("(prefers-contrast: more)").addEventListener("change", run);
  window.addEventListener("load", run, { once: true });
  run();
};

/** Calls `then` with the page's scheme now and on every change to it. */
const followScheme = (then: (scheme: PageScheme) => void) => {
  let last: PageScheme | undefined;

  followTheme((system) => {
    const scheme = pageScheme(system);

    if (scheme === last) return;

    last = scheme;
    then(scheme);
  });
};

/**
 * Calls `then` with the theme widgets draw with, now and when it changes,
 * once a burst of changes has settled.
 */
const followWidgetTheme = (then: (theme: WidgetTheme) => void) => {
  let last: string | undefined;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  followTheme((system) => {
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      const theme = readWidgetTheme(pageScheme(system));
      const text = JSON.stringify(theme);

      if (theme === undefined || text === last) return;

      last = text;
      then(theme);
    }, 100);
  });
};

/** Whether the shell keeps a theme for widgets, so an older one isn't sent it. */
const keepsWidgetTheme = ({ version }: ShellInfo) => {
  const [major = 0, minor = 0] = version.split(".").map(Number);

  return major > 0 || minor >= 11;
};

const dispatchShare = (share: ShellShare) =>
  window.dispatchEvent(new CustomEvent("gw-share", { detail: share }));

const dispatchDeepLink = (link: DeepLink) =>
  window.dispatchEvent(new CustomEvent("gw-deep-link", { detail: link }));

/**
 * Whether the browser opens a camera for a file input with `capture`: only a
 * touch-first one does, and listing its cameras asks for no permission.
 */
const browserCameraAvailable = async () => {
  try {
    if (!matchMedia("(pointer: coarse)").matches) return false;

    const devices = await navigator.mediaDevices.enumerateDevices();

    return devices.some(({ kind }) => kind === "videoinput");
  } catch {
    // Such as a page over plain HTTP, which has no `mediaDevices`
    return false;
  }
};

/** The PWA floor, for a page outside the shell. */
const connectFloor = (
  config: ResolvedMobileConfig,
  options: ConnectMobileOptions,
): Mobile => {
  const pwa =
    options.pwa === undefined
      ? undefined
      : connectPwa(options.pwa, {
          onShare: (share) => options.onShare?.(share),
        });

  const registration = async () => pwa?.worker;

  return {
    shell: false,
    config,
    info: undefined,
    pwa,
    call: async () => {
      throw new Error(`There's no ${bridgeObjectName} outside the shell`);
    },
    openExternal: async (url) => {
      window.open(url, "_blank", "noopener");
    },
    notify: async (notice) => {
      const worker = await registration();

      if (
        !config.notifications ||
        worker === undefined ||
        Notification.permission !== "granted"
      ) {
        options.onNotice?.(notice);

        return;
      }

      const shown: PushNotificationOptions = { data: { link: notice.link } };

      if (notice.body !== undefined) shown.body = notice.body;

      // One that replaces another alerts again, as it does in the shell. An
      // empty tag is no tag, and `renotify` without one throws
      if (notice.tag !== undefined && notice.tag !== "") {
        shown.tag = notice.tag;
        shown.renotify = true;
      }

      await worker.showNotification(notice.heading, shown);
    },
    requestNotifications: async () => {
      if (!config.notifications || globalThis.Notification === undefined)
        return "denied";

      // Dismissing the prompt leaves `default`, which can't post either
      return (await Notification.requestPermission()) === "granted"
        ? "granted"
        : "denied";
    },
    subscribePush: async (push) => subscribePush(await registration(), push),
    unsubscribePush: async (push) =>
      unsubscribePush(await registration(), push),
    pushState: async () => pushState(await registration()),
    localNetwork: async () => "granted",
    discoverServices: async () => {
      throw new Error("Service discovery needs the Android shell");
    },
    scanQr: async () => {
      throw new Error("The QR scanner needs the Android shell");
    },
    cameraAvailable: browserCameraAvailable,
    speechAvailable: async () => false,
    releaseShare: async () => {},
    recognizeSpeech: async () => {
      throw new Error("Speech input needs the Android shell");
    },
    setShortcuts: async () => 0,
    pinShortcut: async () => false,
    disableShortcuts: async () => {},
    saveFile: async (file) => downloadFile(file),
  };
};

/**
 * Connects to the shell when the page runs in it, or sets up the PWA floor
 * with `options.pwa` when it doesn't.
 */
export const connectMobile = async (
  mobileConfig: MobileConfig = {},
  options: ConnectMobileOptions = {},
): Promise<Mobile> => {
  const config = resolveConfig(mobileConfig);
  const shell = globalThis.groundworkShell;

  if (shell === undefined) return connectFloor(config, options);

  const pending = new Map<number, Waiting>();
  let next = 0;

  const send = (name: string, params?: Schema.Json) =>
    new Promise<Schema.Json>((resolve, reject) => {
      next += 1;
      pending.set(next, { resolve, reject });
      shell.postMessage(
        JSON.stringify({ type: "request", id: next, name, params }),
      );
    });

  const call = async <S extends Schema.ConstraintDecoder<unknown>>(
    name: string,
    reply: S,
    params?: Schema.Json,
  ): Promise<S["Type"]> =>
    Schema.decodeUnknownPromise(reply)(await send(name, params));

  // A shell older than the request can't do what it asks about
  const available = async (
    name:
      | "cameraAvailable"
      | "releaseShare"
      | "speechAvailable"
      | "systemBars"
      | "widgetTheme",
    params?: Schema.Json,
  ) => {
    try {
      return await call(name, mobileRequests[name], params);
    } catch (error) {
      if (error instanceof Error && error.message === unknownRequest(name))
        return false;

      throw error;
    }
  };

  const onMessage = ({ name, data = null }: BridgeMessage) => {
    switch (name) {
      case "notice": {
        const notice = read(Notice, data);

        if (notice !== undefined) options.onNotice?.(notice);

        return;
      }

      case "deepLink": {
        const link = read(DeepLink, data);

        if (link === undefined) return;

        options.onDeepLink?.(link.url);
        dispatchDeepLink(link);

        return;
      }

      case "share": {
        const share = read(ShellShare, data);

        if (share === undefined) return;

        options.onShare?.(share);
        dispatchShare(share);

        return;
      }

      case "androidTheme": {
        const theme = read(AndroidThemeMessage, data);

        if (theme !== undefined) options.onAndroidTheme?.(theme.colors);

        return;
      }

      default:
        options.onMessage?.(name, data);
    }
  };

  shell.onmessage = ({ data }) => {
    const incoming = decodeIncomingText(data);

    if (incoming === undefined) return;

    if (incoming.type === "message") {
      onMessage(incoming);

      return;
    }

    const waiting = pending.get(incoming.id);

    pending.delete(incoming.id);

    if (incoming.ok) waiting?.resolve(incoming.value ?? null);
    else
      waiting?.reject(
        new Error(incoming.error ?? "The shell refused the request"),
      );
  };

  const info = await call("info", mobileRequests.info);

  if (config.androidTheme && options.onAndroidTheme !== undefined) {
    const { onAndroidTheme } = options;

    void call("androidTheme", mobileRequests.androidTheme).then(({ colors }) =>
      onAndroidTheme(colors),
    );
  }

  if (config.systemBars) {
    followScheme((scheme) => void available("systemBars", { scheme }));
  }

  if (keepsWidgetTheme(info)) {
    followWidgetTheme((theme) => void available("widgetTheme", theme));
  }

  return {
    shell: true,
    config,
    info,
    pwa: undefined,
    call,
    openExternal: async (url) => {
      await call("openExternal", mobileRequests.openExternal, { url });
    },
    notify: async (notice) => {
      const shown =
        config.notifications &&
        (await call("notify", mobileRequests.notify, noticeJson(notice)));

      if (!shown) options.onNotice?.(notice);
    },
    requestNotifications: () =>
      call("requestNotifications", mobileRequests.requestNotifications),
    subscribePush: (push) =>
      call("subscribePush", mobileRequests.subscribePush, pushParams(push)),
    unsubscribePush: async (push) => {
      await call(
        "unsubscribePush",
        mobileRequests.unsubscribePush,
        pushParams(push),
      );
    },
    pushState: () => call("pushState", mobileRequests.pushState),
    localNetwork: () => call("localNetwork", mobileRequests.localNetwork),
    discoverServices: ({ type, mode, timeoutMs }) => {
      const params: DiscoveryParams = { type };

      if (mode !== undefined) params["mode"] = mode;

      if (timeoutMs !== undefined) params["timeoutMs"] = timeoutMs;

      return call("discoverServices", mobileRequests.discoverServices, params);
    },
    scanQr: async ({ hint } = {}) => {
      const params: ScanParams = {};

      if (hint !== undefined) params["hint"] = hint;

      return (await call("scanQr", mobileRequests.scanQr, params)) ?? undefined;
    },
    cameraAvailable: () => available("cameraAvailable"),
    speechAvailable: () => available("speechAvailable"),
    releaseShare: async (ids) => {
      if (ids.length > 0) await available("releaseShare", { ids: [...ids] });
    },
    recognizeSpeech: async ({ prompt, language } = {}) => {
      const params: SpeechParams = {};

      if (prompt !== undefined) params["prompt"] = prompt;

      if (language !== undefined) params["language"] = language;

      return (
        (await call(
          "recognizeSpeech",
          mobileRequests.recognizeSpeech,
          params,
        )) ?? undefined
      );
    },
    setShortcuts: (shortcuts) =>
      call("setShortcuts", mobileRequests.setShortcuts, {
        shortcuts: shortcuts.map((shortcut) => shortcutJson(shortcut)),
      }),
    pinShortcut: (shortcut) =>
      call("pinShortcut", mobileRequests.pinShortcut, shortcutJson(shortcut)),
    disableShortcuts: async (ids, message) => {
      const params: DisableParams = { ids: [...ids] };

      if (message !== undefined) params["message"] = message;

      await call("disableShortcuts", mobileRequests.disableShortcuts, params);
    },
    saveFile: async (file) => {
      const blob = blobOf(file);

      await call("saveFile", mobileRequests.saveFile, {
        name: file.name,
        type: blob.type || file.type,
        data: await base64Of(blob),
      });
    },
  };
};
