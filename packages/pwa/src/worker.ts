/**
 * The service worker half of `@timmo001/groundwork-pwa`: keeps the app shell
 * so the app starts offline. Pages come from the network first and fall back
 * to the cached start page; the app's other files come from the cache while
 * a fresh copy is fetched for next time. Requests to other origins, such as
 * the app's backend, are left alone unless one of the app's routes takes them.
 *
 * The app's `sw.ts`, bundled to the config's `offline.worker`:
 *
 *   import { serveShell, type ShellWorkerScope } from "@timmo001/groundwork-pwa/worker";
 *   import config from "../pwa.config.ts";
 *
 *   declare const self: ShellWorkerScope;
 *
 *   serveShell(self, config);
 *
 * Built with `buildPwa` or the Vite plugin, it takes its cache version and
 * the page's hashed files from the build.
 */
import { Option, Schema } from "effect";

import { resolveConfig, type PwaConfig } from "./config.ts";
import {
  decodePushClose,
  decodePushPayload,
  type PushAction,
  type PushPayload,
} from "./push.ts";

/** An install or activate event, which the worker can keep alive. */
export interface ShellExtendableEvent extends Event {
  readonly waitUntil: (promise: Promise<unknown>) => void;
}

/** A request the worker can answer. */
export interface ShellFetchEvent extends ShellExtendableEvent {
  readonly request: Request;
  readonly respondWith: (response: Promise<Response>) => void;
}

/** The parts of a service worker's global scope the shell uses. */
export interface ShellWorkerScope {
  readonly location: { readonly href: string; readonly origin: string };
  readonly caches: CacheStorage;
  readonly clients: { readonly claim: () => Promise<void> };
  readonly skipWaiting: () => Promise<void>;
  readonly addEventListener: {
    (
      type: "install" | "activate",
      listener: (event: ShellExtendableEvent) => void,
    ): void;
    (type: "fetch", listener: (event: ShellFetchEvent) => void): void;
  };
}

/** The shell's cache, for the strategies and the app's own routes. */
export interface ShellCache {
  readonly caches: CacheStorage;
  /** This build's cache, such as `gw-shell-1`. */
  readonly name: string;
}

/**
 * One of the app's own routes, tried before the shell's. Return a response
 * to answer the request, or `undefined` to leave it to the next route and
 * then the shell.
 */
export type ShellRoute = (
  event: ShellFetchEvent,
  cache: ShellCache,
) => Promise<Response> | undefined;

/** What `serveShell` takes beside the config. */
export interface ShellOptions {
  /**
   * The cache's version. A new one, such as the build's commit, replaces the
   * old cache once the new worker takes over. Defaults to the build's, from
   * `buildPwa` or the Vite plugin, or `dev` without one.
   */
  readonly version?: string;
  /**
   * Files cached on install beside the config's `offline.shell`, such as the
   * page's hashed script and styles. Defaults to the ones `buildPwa` or the
   * Vite plugin found.
   */
  readonly extraShell?: readonly string[];
  /** The app's routes, tried in order before the shell's. */
  readonly routes?: readonly ShellRoute[];
}

/** Set by the build, which replaces each use below with its value. */
declare const process: {
  readonly env: {
    readonly GROUNDWORK_PWA_VERSION?: string;
    readonly GROUNDWORK_PWA_SHELL?: string;
  };
};

// Without a build that sets them, `process` doesn't exist in a worker
const fromBuild = (read: () => string | undefined) => {
  try {
    return read();
  } catch {
    return undefined;
  }
};

/** The version the build set, or `dev` without one. */
export const buildVersion =
  fromBuild(() => process.env.GROUNDWORK_PWA_VERSION) ?? "dev";

/** The hashed files the build found to keep for offline starts. */
export const buildShell: readonly string[] = Option.getOrElse(
  Schema.decodeUnknownOption(
    Schema.fromJsonString(Schema.Array(Schema.String)),
  )(fromBuild(() => process.env.GROUNDWORK_PWA_SHELL) ?? "[]"),
  () => [],
);

const cachePrefix = "gw-shell-";

/**
 * Puts a whole, good same-origin response in the cache, and passes it on. A
 * part of one, such as a video's 206 for a seek, isn't kept: the cache
 * refuses it, which would fail the request.
 */
export const keepResponse = async (
  cache: ShellCache,
  request: Request,
  response: Response,
): Promise<Response> => {
  if (response.status === 200 && response.type === "basic") {
    const open = await cache.caches.open(cache.name);

    await open.put(request, response.clone());
  }

  return response;
};

/**
 * Fetches from the network and keeps the response, falling back to the
 * cached copy, then to `fallback`, such as the start page, when offline.
 */
export const networkFirst = (
  cache: ShellCache,
  request: Request,
  fallback?: string,
): Promise<Response> =>
  fetch(request)
    .then((response) => keepResponse(cache, request, response))
    .catch(async () => {
      const cached =
        (await cache.caches.match(request, { ignoreSearch: true })) ??
        (fallback === undefined
          ? undefined
          : await cache.caches.match(fallback));

      return cached ?? Response.error();
    });

/** Answers from the cache while a fresh copy is fetched for next time. */
export const staleWhileRevalidate = async (
  cache: ShellCache,
  event: ShellFetchEvent,
): Promise<Response> => {
  const { request } = event;
  const cached = await cache.caches.match(request);

  const fresh = fetch(request).then((response) =>
    keepResponse(cache, request, response),
  );

  if (cached === undefined) return fresh;

  event.waitUntil(fresh.catch(() => undefined));

  return cached;
};

/** Caches the app shell and answers the app's requests from it when offline. */
export const serveShell = (
  scope: ShellWorkerScope,
  config: PwaConfig,
  {
    version = buildVersion,
    extraShell = buildShell,
    routes = [],
  }: ShellOptions = {},
): void => {
  const pwa = resolveConfig(config);
  const startUrl = new URL(pwa.startUrl, scope.location.href).href;

  const cache: ShellCache = {
    caches: scope.caches,
    name: `${cachePrefix}${version}`,
  };

  const shell =
    pwa.offline === false
      ? []
      : [...new Set([...pwa.offline.shell, ...extraShell])].map(
          (url) => new URL(url, scope.location.href).href,
        );

  scope.addEventListener("install", (event) => {
    event.waitUntil(
      scope.caches
        .open(cache.name)
        .then((open) => open.addAll(shell))
        .then(() => scope.skipWaiting()),
    );
  });

  scope.addEventListener("activate", (event) => {
    event.waitUntil(
      scope.caches
        .keys()
        .then((names) =>
          Promise.all(
            names
              .filter(
                (name) => name.startsWith(cachePrefix) && name !== cache.name,
              )
              .map((name) => scope.caches.delete(name)),
          ),
        )
        .then(() => scope.clients.claim()),
    );
  });

  scope.addEventListener("fetch", (event) => {
    for (const route of routes) {
      const response = route(event, cache);

      if (response !== undefined) {
        event.respondWith(response);

        return;
      }
    }

    const { request } = event;

    if (
      request.method !== "GET" ||
      new URL(request.url).origin !== scope.location.origin
    )
      return;

    event.respondWith(
      request.mode === "navigate"
        ? networkFirst(cache, request, startUrl)
        : staleWhileRevalidate(cache, event),
    );
  });
};

/** A push arriving at the worker. */
export interface ShellPushEvent extends ShellExtendableEvent {
  readonly data: { readonly text: () => string } | null;
}

/** A tap on one of the app's notifications, or on one of its buttons. */
export interface ShellNotificationEvent extends ShellExtendableEvent {
  readonly notification: {
    readonly close: () => void;
    readonly data: unknown;
  };
  /** The button's `action`, or empty for the notification itself. */
  readonly action?: string;
}

/**
 * A notification's options with its buttons and picture, which only some
 * browsers show, and whether it alerts again in place of one with its tag.
 * TypeScript's DOM types leave them out.
 */
export interface PushNotificationOptions extends NotificationOptions {
  actions?: ReadonlyArray<{
    readonly action: string;
    readonly title: string;
  }>;
  image?: string;
  /** Needs a `tag`: a browser refuses the notification without one. */
  renotify?: boolean;
}

/** An open window of the app, which a notification tap can bring forward. */
export interface ShellWindowClient {
  readonly url: string;
  readonly focus: () => Promise<object>;
  readonly navigate: (url: string) => Promise<object | null>;
}

/** The parts of a service worker's global scope push uses. */
export interface PushWorkerScope {
  readonly location: { readonly href: string };
  readonly registration: {
    readonly showNotification: (
      title: string,
      options?: PushNotificationOptions,
    ) => Promise<void>;
    /** The notifications showing with `tag`, which a `PushClose` closes. */
    readonly getNotifications: (filter: {
      readonly tag: string;
    }) => Promise<ReadonlyArray<{ readonly close: () => void }>>;
  };
  readonly clients: {
    readonly matchAll: (options: {
      readonly type: "window";
      readonly includeUncontrolled: boolean;
    }) => Promise<readonly ShellWindowClient[]>;
    readonly openWindow: (url: string) => Promise<object | null>;
  };
  readonly addEventListener: {
    (type: "push", listener: (event: ShellPushEvent) => void): void;
    (
      type: "notificationclick",
      listener: (event: ShellNotificationEvent) => void,
    ): void;
  };
}

/** What `servePush` takes beside the config. Each replaces a default. */
export interface PushOptions {
  /** The notification for a payload. Defaults to {@link pushNotification}. */
  readonly show?: (payload: PushPayload) => {
    readonly title: string;
    readonly options: PushNotificationOptions;
  };
  /**
   * The page a tap opens, given the button tapped, if one was. Defaults to
   * the button's `link`, else the payload's, else the start page.
   */
  readonly open?: (
    payload: PushPayload,
    action: PushAction | undefined,
  ) => string | undefined;
  /**
   * Called with a push that's neither a payload nor a `PushClose`,
   * which shows nothing by default.
   */
  readonly onOther?: (text: string) => Promise<void> | void;
}

/**
 * The default notification for a payload: its title and body, the tag that
 * makes like ones replace each other, quiet for a passive one, its buttons,
 * each named by its place in `actions`, and the payload kept on the
 * notification for the tap. Ongoing work shows its status, progress and the
 * time it started, and stays until it's done. One that replaces another
 * alerts again, but an update to ongoing work only with `level: "alert"`.
 */
export const pushNotification = (payload: PushPayload) => {
  // Shown only against a maximum, and held between 0 and 100%
  const amount = payload.ongoing?.progress;

  const progress =
    amount === undefined || !(amount.max > 0)
      ? ""
      : ` (${Math.round(Math.min(1, Math.max(0, amount.value / amount.max)) * 100)}%)`;

  // A browser notification can't tick, so it says when the work started
  const started =
    payload.ongoing?.started === undefined || payload.ongoing.done === true
      ? ""
      : ` · Started ${new Date(payload.ongoing.started).toLocaleTimeString(undefined, { timeStyle: "short" })}`;

  const body =
    payload.ongoing === undefined
      ? payload.body
      : `${payload.ongoing.status}${progress}${started}`;

  const tag = payload.ongoing?.id ?? payload.tag;

  const options: PushNotificationOptions = {
    data: payload,
    silent: payload.level === "passive",
    requireInteraction:
      payload.ongoing !== undefined && payload.ongoing.done !== true,
  };

  if (payload.actions !== undefined)
    options.actions = payload.actions.map(({ title }, index) => ({
      action: String(index),
      title,
    }));

  if (body !== undefined) options.body = body;

  // An empty tag is no tag, and `renotify` without one throws
  if (tag !== undefined && tag !== "") {
    options.tag = tag;
    options.renotify =
      payload.level === "alert" ||
      (payload.level === undefined && payload.ongoing === undefined);
  }

  if (payload.image !== undefined) options.image = payload.image;

  return { title: payload.title, options };
};

/** The button a tap was on, by the place `pushNotification` named it with. */
const tappedAction = (
  payload: PushPayload,
  action: string | undefined,
): PushAction | undefined =>
  action === undefined || action === ""
    ? undefined
    : payload.actions?.[Number(action)];

/**
 * Shows the app's pushes as notifications and opens the app at the page a
 * tap points to, bringing an open window forward rather than opening another.
 * A `PushClose` closes the notifications with its tags, and ongoing work with
 * `cancel` its own.
 */
export const servePush = (
  scope: PushWorkerScope,
  config: PwaConfig,
  { show = pushNotification, open, onOther }: PushOptions = {},
): void => {
  const pwa = resolveConfig(config);
  const base = new URL(pwa.scope, scope.location.href).href;

  /** Closes the app's notifications showing with any of these tags. */
  const closeTagged = (tags: ReadonlyArray<string>) =>
    Promise.all(
      tags.map(async (tag) => {
        for (const shown of await scope.registration.getNotifications({ tag }))
          shown.close();
      }),
    );

  scope.addEventListener("push", (event) => {
    const text = event.data?.text() ?? "";
    const payload = decodePushPayload(text);

    if (payload === undefined) {
      const taken = decodePushClose(text);

      if (taken !== undefined) event.waitUntil(closeTagged(taken.close));
      else if (onOther !== undefined)
        event.waitUntil(Promise.resolve(onOther(text)));

      return;
    }

    // Ongoing work that's canceled takes its notification back
    if (payload.ongoing?.cancel === true) {
      event.waitUntil(closeTagged([payload.ongoing.id]));

      return;
    }

    const { title, options } = show(payload);

    // A browser reads a relative picture from the worker's own address, so
    // resolve it against the scope as links are
    const shown =
      options.image === undefined
        ? options
        : { ...options, image: new URL(options.image, base).href };

    event.waitUntil(scope.registration.showNotification(title, shown));
  });

  scope.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const payload = decodePushPayload(JSON.stringify(event.notification.data));

    const action =
      payload === undefined ? undefined : tappedAction(payload, event.action);

    const target = new URL(
      (payload === undefined ? undefined : open?.(payload, action)) ??
        action?.link ??
        payload?.link ??
        pwa.startUrl,
      base,
    ).href;

    event.waitUntil(
      scope.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then(async (windows) => {
          const existing = windows.find(({ url }) => url.startsWith(base));

          if (existing === undefined) return scope.clients.openWindow(target);

          await existing.navigate(target);

          return existing.focus();
        }),
    );
  });
};
