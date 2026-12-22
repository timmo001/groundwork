/**
 * The push contract: how a service keeps its clients' push subscriptions and
 * what it sends them. One shape for the PWA's Web Push, the Android shell's
 * UnifiedPush and every service that pushes, documented on the Behavior page.
 */
import { Option, Schema } from "effect";

/** The service's routes, under its own base URL. */
export const pushRoutes = {
  /** `GET`: the VAPID public key, as {@link VapidKey}. */
  vapidKey: "push/vapid-key",
  /** `POST` a {@link PushSubscription}; `DELETE` with `{ endpoint }` to stop. */
  subscriptions: "push/subscriptions",
} as const;

/** The VAPID public key, base64url, for `pushManager.subscribe`. */
export const VapidKey = Schema.Struct({ publicKey: Schema.String });

export interface VapidKey extends Schema.Schema.Type<typeof VapidKey> {}

/** The client a subscription belongs to, kept so one client has one. */
export const PushClient = Schema.Struct({
  /** Stable per install, such as a random id kept in storage. */
  id: Schema.String,
  /** What people see in the service's list of clients, such as "Pixel 9". */
  name: Schema.String,
  platform: Schema.Literals(["web", "android"]),
});

export interface PushClient extends Schema.Schema.Type<typeof PushClient> {}

/**
 * A subscription, as `PushSubscription.toJSON()` gives it in the browser and
 * the shell sends a UnifiedPush endpoint. Posting one for a known client
 * replaces that client's last.
 */
export const PushSubscription = Schema.Struct({
  endpoint: Schema.String,
  keys: Schema.Struct({ p256dh: Schema.String, auth: Schema.String }),
  client: PushClient,
});

export interface PushSubscription extends Schema.Schema.Type<
  typeof PushSubscription
> {}

/** Ongoing work, shown as a Live Update on Android 16 and a plain one below. */
export const PushOngoing = Schema.Struct({
  /** Replaces the last update with the same id, and ends it when `done`. */
  id: Schema.String,
  status: Schema.String,
  progress: Schema.optionalKey(
    Schema.Struct({ value: Schema.Number, max: Schema.Number }),
  ),
  done: Schema.optionalKey(Schema.Boolean),
  /** Removes the ongoing notification with this id when true. */
  cancel: Schema.optionalKey(Schema.Boolean),
  /** When the work started, in Unix milliseconds, for a running timer. */
  started: Schema.optionalKey(Schema.Number),
});

export interface PushOngoing extends Schema.Schema.Type<typeof PushOngoing> {}

/** A background request a notification button sends back to its service. */
export const PushActionRequest = Schema.Struct({
  /** The route on the service's own origin, resolved against the service URL. */
  path: Schema.String,
  /** HTTP method; defaults to `POST`. */
  method: Schema.optionalKey(Schema.Literals(["POST", "PUT", "DELETE"])),
  /** JSON fields sent as the request body. */
  body: Schema.optionalKey(Schema.Record(Schema.String, Schema.Unknown)),
});

export interface PushActionRequest extends Schema.Schema.Type<
  typeof PushActionRequest
> {}

/** Inline text input on a notification button, merged into the request body. */
export const PushActionReply = Schema.Struct({
  /** Hint shown in the reply input; falls back to the shell's `replyHint` label. */
  placeholder: Schema.optionalKey(Schema.String),
  /** JSON key the typed text is placed under in the request body; defaults to `reply`. */
  field: Schema.optionalKey(Schema.String),
});

export interface PushActionReply extends Schema.Schema.Type<
  typeof PushActionReply
> {}

/** A button on the notification, opening a page or sending a request in place. */
export const PushAction = Schema.Struct({
  title: Schema.String,
  /** The page it opens, relative to the app's scope like the payload's `link`. */
  link: Schema.optionalKey(Schema.String),
  /** Background request sent to the service when the shell enables `answerInPlace`. */
  request: Schema.optionalKey(PushActionRequest),
  /** Inline text input whose text is merged into `request.body`. */
  reply: Schema.optionalKey(PushActionReply),
});

export interface PushAction extends Schema.Schema.Type<typeof PushAction> {}

/**
 * What a push carries. The notification points at a page: `link` opens it,
 * relative to the app's scope, and each of `actions` is a button with a page
 * of its own. `data` is the app's own, passed through.
 */
export const PushPayload = Schema.Struct({
  title: Schema.String,
  body: Schema.optionalKey(Schema.String),
  tone: Schema.optionalKey(
    Schema.Literals([
      "neutral",
      "accent",
      "info",
      "success",
      "warning",
      "danger",
      "important",
    ]),
  ),
  link: Schema.optionalKey(Schema.String),
  /**
   * Buttons beside the tap, in order. A browser shows as many as its
   * `Notification.maxActions` allows, and some show none, so the tap's `link`
   * stays the main page.
   */
  actions: Schema.optionalKey(Schema.Array(PushAction)),
  /**
   * A picture shown large on the notification, such as a camera's frame.
   * Relative to the app's scope like `link`, and fetched with the app's
   * sign-in, so it can sit behind the service's auth.
   */
  image: Schema.optionalKey(Schema.String),
  /** Like notifications share a tag, so a new one replaces the last. */
  tag: Schema.optionalKey(Schema.String),
  /** An alert shows on screen; a passive one only goes to the shade. */
  level: Schema.optionalKey(Schema.Literals(["alert", "passive"])),
  ongoing: Schema.optionalKey(PushOngoing),
  /**
   * When the notification stops being useful, in Unix milliseconds. The shell
   * takes it away then; a browser can't time one out, so the PWA ignores it.
   */
  expires: Schema.optionalKey(Schema.Number),
  data: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
});

export interface PushPayload extends Schema.Schema.Type<typeof PushPayload> {}

const decodePayloadJson = Schema.decodeUnknownOption(
  Schema.fromJsonString(PushPayload),
);

/** Reads a push's text, or `undefined` when it isn't a payload. */
export const decodePushPayload = (text: string): PushPayload | undefined =>
  Option.getOrUndefined(decodePayloadJson(text));

/**
 * A push that takes notifications back: each one showing with one of these
 * tags is removed, such as once what it was about is answered elsewhere. It
 * shows nothing of its own, so a client that doesn't know it ignores it.
 */
export const PushClose = Schema.Struct({
  close: Schema.Array(Schema.String),
});

export interface PushClose extends Schema.Schema.Type<typeof PushClose> {}

const decodeCloseJson = Schema.decodeUnknownOption(
  Schema.fromJsonString(PushClose),
);

/** Reads a push's text as a {@link PushClose}, or `undefined` when it isn't one. */
export const decodePushClose = (text: string): PushClose | undefined =>
  Option.getOrUndefined(decodeCloseJson(text));

/** What `DELETE push/subscriptions` takes. */
export const PushUnsubscribe = Schema.Struct({ endpoint: Schema.String });

export interface PushUnsubscribe extends Schema.Schema.Type<
  typeof PushUnsubscribe
> {}

const decodeSubscriptionJson = Schema.decodeUnknownOption(
  Schema.fromJsonString(PushSubscription),
);

const decodeUnsubscribeJson = Schema.decodeUnknownOption(
  Schema.fromJsonString(PushUnsubscribe),
);

/** For a service: reads a posted subscription, or `undefined`. */
export const decodePushSubscription = (
  text: string,
): PushSubscription | undefined =>
  Option.getOrUndefined(decodeSubscriptionJson(text));

/** For a service: reads a `DELETE` body, or `undefined`. */
export const decodePushUnsubscribe = (
  text: string,
): PushUnsubscribe | undefined =>
  Option.getOrUndefined(decodeUnsubscribeJson(text));
