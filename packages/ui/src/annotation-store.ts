/**
 * Where comments are kept until they're sent: IndexedDB, keyed by what's being
 * commented on. Each change is written as it's made, other tabs follow, and a
 * send goes through one lock, so pressing twice or from two tabs sends once.
 * When the browser refuses storage, `state` says so and comments last as long
 * as the page.
 *
 * @module
 */
import { Option, Schema } from "effect";
import { agentText } from "./annotation-text.js";
import type { CommentPictures } from "./annotation-picture.js";
import { CommentSchema } from "./annotation-schema.js";
import type { Comment, Target } from "./annotation.js";

/** What the app's `send` gets. */
export interface CommentBatch {
  /** The same for a retry of the same comments, so a server can drop a repeat. */
  readonly id: string;
  readonly subject: string;
  readonly comments: readonly Comment[];
  readonly pictures: ReadonlyMap<string, CommentPictures>;
  /** The comments as plain text, as `agentText` writes them. */
  readonly text: string;
}

export type SendResult = "sent" | "failed";

/** Sends a batch, answering whether it arrived. Throwing is a failure too. */
export type SendComments = (batch: CommentBatch) => Promise<SendResult>;

/** What a new comment starts from. */
export interface NewComment {
  readonly target: Target;
  readonly where: string;
  readonly pictures?: CommentPictures | undefined;
  /** What was typed to start it. */
  readonly text?: string | undefined;
}

interface Kept {
  readonly subject: string;
  readonly comment: Comment;
  readonly pictures?: CommentPictures | undefined;
}

const decodeComment = Schema.decodeUnknownOption(CommentSchema);

const copy = async (stored: Blob) =>
  new Blob([await stored.arrayBuffer()], { type: stored.type });

// WebKit refuses to store again a Blob it read back, as every later change to
// a comment would, so what's read is kept as copies
const copied = async (record: Kept): Promise<Kept> => {
  const { pictures } = record;

  if (pictures === undefined) return record;

  const [crop, whole] = await Promise.all([
    copy(pictures.crop),
    copy(pictures.whole),
  ]);

  return { ...record, pictures: { ...pictures, crop, whole } };
};

const request = <T>(wanted: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    wanted.onsuccess = () => {
      resolve(wanted.result);
    };

    wanted.onerror = () => {
      reject(wanted.error ?? new Error("Storage refused"));
    };
  });

const finished = (transaction: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => {
      resolve();
    };

    transaction.onabort = () => {
      reject(transaction.error ?? new Error("Storage refused"));
    };

    // WebKit completes a committed transaction whose write failed, as a
    // throwaway session's does for a Blob, so the error counts by itself
    transaction.onerror = () => {
      reject(transaction.error ?? new Error("Storage refused"));
    };
  });

const open = (name: string) => {
  const opening = indexedDB.open(name, 1);

  opening.onupgradeneeded = () => {
    opening.result
      .createObjectStore("comments", { keyPath: "comment.id" })
      .createIndex("subject", "subject");
  };

  return request(opening);
};

// `randomUUID` is only there on HTTPS and localhost
const newId = () =>
  [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

/** Whether there's anything in it to keep. */
const hasContent = (comment: Comment) =>
  comment.thumbsUp || comment.text.trim() !== "";

/**
 * The comments on one thing, such as a page or a picture, named by `subject`.
 * `comments` is what it holds now, and it fires `change` when that or
 * anything else here moves on.
 */
export class CommentStore extends EventTarget {
  // The stores on this page by database and subject, which pass changes to
  // each other once storage can't keep them in step
  static readonly #open = new Map<string, Set<CommentStore>>();

  /** `unavailable` when the browser refuses storage. */
  state: "loading" | "ready" | "unavailable" = "loading";

  /** Whether a send is under way in this tab. */
  sending = false;

  readonly subject: string;

  /** Resolves once what was stored is here. */
  readonly ready: Promise<void>;

  readonly #database: string;

  readonly #kept = new Map<string, Kept>();

  readonly #unplaced = new Set<string>();

  readonly #channel: BroadcastChannel | undefined;

  readonly #peers: Set<CommentStore>;

  #db: IDBDatabase | undefined;

  // One write after another, so a later one never lands first
  #writing: Promise<void>;

  constructor(subject: string, { database = "gw-annotations" } = {}) {
    super();
    this.subject = subject;
    this.#database = database;

    const key = JSON.stringify([database, subject]);

    this.#peers = CommentStore.#open.get(key) ?? new Set();
    this.#peers.add(this);
    CommentStore.#open.set(key, this.#peers);

    this.#channel =
      typeof BroadcastChannel === "undefined"
        ? undefined
        : new BroadcastChannel(database);

    this.#channel?.addEventListener("message", (event) => {
      if (event.data === subject) void this.#queue(() => this.#load());
    });

    this.#writing = open(database).then(
      async (db) => {
        this.#db = db;

        // Another store here without storage holds more than it has
        if ([...this.#peers].some((store) => store.#lost)) this.#refused();
        else await this.#load();
      },
      () => {
        this.#refused();
      },
    );

    // Loaded, and a send a closed page left behind put right
    this.ready = this.#writing.then(() => this.#recover());
  }

  /** The comments, in the order of their numbers. */
  get comments(): readonly Comment[] {
    return [...this.#kept.values()]
      .map(({ comment }) => comment)
      .toSorted((a, b) => a.number - b.number);
  }

  /** The ids of the comments that couldn't be placed, as `place` was told. */
  get unplaced(): ReadonlySet<string> {
    return this.#unplaced;
  }

  /** The number the next new comment will have, unless another tab takes it. */
  get nextNumber() {
    return (this.comments.at(-1)?.number ?? 0) + 1;
  }

  /**
   * Starts a comment without keeping it. It's only stored once `save` gets it
   * with text or a thumbs up.
   */
  draft({ target, where, text = "" }: NewComment): Comment {
    const now = Date.now();

    return {
      id: newId(),
      number: this.nextNumber,
      target,
      where,
      text,
      thumbsUp: false,
      created: now,
      updated: now,
      state: "draft",
    };
  }

  /** The pictures kept with a comment. */
  pictures(id: string) {
    return this.#kept.get(id)?.pictures;
  }

  /** Says whether a comment could be placed on what's shown now. */
  place(id: string, placed: boolean) {
    if (placed === !this.#unplaced.has(id)) return;

    if (placed) this.#unplaced.delete(id);
    else this.#unplaced.add(id);

    this.#changed();
  }

  /**
   * Keeps a comment as it stands, or removes it when it's empty. One that's
   * being sent or was sent is left as it is. Call it on every change, such as
   * each keystroke.
   */
  save(comment: Comment, pictures?: CommentPictures) {
    return this.#queue(() => this.#keep(comment, pictures));
  }

  /**
   * Keeps a change to a comment, made to it as it stands once everything saved
   * before is written, so an older copy never lands over a newer one. One that
   * isn't kept is left alone, as is one `change` answers `undefined` for.
   */
  update(
    id: string,
    change: (comment: Comment) => Comment | undefined,
    pictures?: CommentPictures,
  ) {
    return this.#queue(async () => {
      await this.#load();

      const kept = this.#kept.get(id);
      const next = kept === undefined ? undefined : change(kept.comment);

      if (next !== undefined) await this.#keep(next, pictures);
    });
  }

  remove(id: string) {
    return this.#queue(async () => {
      this.#unplaced.delete(id);

      if (this.#kept.has(id)) await this.#delete(id);
    });
  }

  /** Resolves once everything saved so far is written. */
  flush() {
    return this.#writing;
  }

  /**
   * Gives `send` every comment that isn't sent and marks them by its answer.
   * Answers `busy` while a send is under way, here or in another tab, and
   * `none` with nothing to send. A failure keeps everything.
   */
  async send(send: SendComments): Promise<SendResult | "busy" | "none"> {
    if (this.sending) return "busy";

    this.sending = true;
    this.#changed();

    try {
      await this.ready;

      if (navigator.locks === undefined) return await this.#send(send);

      return await navigator.locks.request(
        `${this.#database}:${this.subject}`,
        { ifAvailable: true },
        async (lock) => (lock === null ? "busy" : await this.#send(send)),
      );
    } finally {
      this.sending = false;
      this.#changed();
    }
  }

  /** Stops following other tabs and closes the database. */
  close() {
    this.#channel?.close();
    void this.#writing.then(() => {
      this.#db?.close();
      this.#peers.delete(this);
    });
  }

  // A send a closed page never finished reads as failed, once no tab holds
  // the lock
  async #recover() {
    // The lock is only taken where there's something to put right, so a send
    // elsewhere never finds it busy for nothing
    if (!this.comments.some(({ state }) => state === "sending")) return;

    await navigator.locks?.request(
      `${this.#database}:${this.subject}`,
      { ifAvailable: true },
      async (lock) => {
        if (lock === null || this.sending) return;

        await this.#queue(async () => {
          await this.#load();

          await this.#put(
            ...[...this.#kept.values()].flatMap((kept) =>
              kept.comment.state === "sending"
                ? [
                    {
                      ...kept,
                      comment: { ...kept.comment, state: "failed" as const },
                    },
                  ]
                : [],
            ),
          );
        });
      },
    );
  }

  async #send(send: SendComments) {
    await this.#queue(() => this.#load());

    // With the lock held, one still `sending` was left by a page that went
    const unsent = [...this.#kept.values()].filter(
      ({ comment }) => comment.state !== "sent",
    );

    if (unsent.length === 0) return "none";

    const batches = new Set(unsent.map(({ comment }) => comment.batch));
    const [last] = batches;
    const id = batches.size === 1 && last !== undefined ? last : newId();

    // The whole batch moves on in one write, so it's said once, as one
    const mark = (state: Comment["state"]) =>
      this.#queue(() =>
        this.#put(
          ...unsent.flatMap(({ comment }) => {
            const kept = this.#kept.get(comment.id);

            // One removed while it was on its way stays removed
            return kept === undefined
              ? []
              : [{ ...kept, comment: { ...kept.comment, state, batch: id } }];
          }),
        ),
      );

    await mark("sending");

    // As it's now kept, which nothing changes while it's sending
    const going = unsent.flatMap(({ comment }) => {
      const kept = this.#kept.get(comment.id);

      return kept === undefined ? [] : [kept];
    });

    const pictures = new Map(
      going.flatMap(({ comment, pictures }) =>
        pictures === undefined ? [] : [[comment.id, pictures] as const],
      ),
    );

    const comments = going
      .map(({ comment }) => comment)
      .toSorted((a, b) => a.number - b.number);

    let result: SendResult = "failed";

    try {
      result = await send({
        id,
        subject: this.subject,
        comments,
        pictures,
        text: agentText(comments, {
          attached: new Set(pictures.keys()),
          unplaced: this.#unplaced,
        }),
      });
    } catch {
      result = "failed";
    }

    await mark(result);

    return result;
  }

  #queue(task: () => Promise<void>) {
    this.#writing = this.#writing.then(task).catch(() => {
      this.#refused();
    });

    return this.#writing;
  }

  async #keep(comment: Comment, pictures?: CommentPictures) {
    const kept = this.#kept.get(comment.id);
    const state = kept?.comment.state ?? "draft";

    if (state === "sending" || state === "sent") return;

    if (!hasContent(comment)) {
      if (kept !== undefined) await this.#delete(comment.id);

      return;
    }

    // A changed comment is a new thing to send, so it leaves its batch and a
    // server doesn't drop it as a repeat
    const { batch: _, ...fresh } = comment;

    const next: Comment = {
      ...fresh,
      // A number is taken for good when it's first kept
      number: kept?.comment.number ?? comment.number,
      updated: Date.now(),
      state: "draft",
    };

    const unchanged =
      kept?.comment.text === comment.text &&
      kept.comment.thumbsUp === comment.thumbsUp &&
      JSON.stringify(kept.comment.target) === JSON.stringify(comment.target);

    const batch = unchanged ? kept.comment.batch : undefined;

    const record = {
      subject: this.subject,
      comment: batch === undefined ? next : { ...next, batch },
      pictures: pictures ?? kept?.pictures,
    };

    await (kept === undefined ? this.#add(record) : this.#put(record));
  }

  async #load() {
    // After a refused write, what's in memory is newer than what's stored
    if (this.#db === undefined || this.#lost) return;

    const stored: Kept[] = await request(
      this.#db
        .transaction("comments")
        .objectStore("comments")
        .index("subject")
        .getAll(this.subject),
    );

    const records = await Promise.all(stored.map(copied));

    // Refused while it was reading
    if (this.#lost) return;

    this.#kept.clear();

    for (const record of records) {
      const comment = decodeComment(record.comment);

      // One written by another shape of this is left where it is
      if (Option.isSome(comment)) {
        this.#kept.set(comment.value.id, { ...record, comment: comment.value });
      }
    }

    this.state = "ready";
    this.#changed();
  }

  get #lost() {
    return this.state === "unavailable";
  }

  // A new comment takes the next free number in the transaction that writes
  // it, so no other tab can take the same one in between
  async #add(record: Kept) {
    const { id } = record.comment;
    let numbered = false;

    const number = (taken: readonly Comment[]) => {
      const numbers = taken.map((comment) => comment.number);

      const next = numbers.includes(record.comment.number)
        ? {
            ...record,
            comment: { ...record.comment, number: Math.max(...numbers) + 1 },
          }
        : record;

      numbered = true;
      this.#kept.set(id, next);

      return next;
    };

    if (this.#db === undefined || this.#lost) {
      const next = number(this.comments);

      await this.#commit([id], (comments) => {
        comments.put(next);
      });

      return;
    }

    try {
      const transaction = this.#db.transaction("comments", "readwrite");
      const comments = transaction.objectStore("comments");

      const stored: IDBRequest<Kept[]> = comments
        .index("subject")
        .getAll(this.subject);

      stored.onsuccess = () => {
        try {
          comments.put(number(stored.result.map(({ comment }) => comment)));
          transaction.commit?.();
          this.#changed();
        } catch {
          transaction.abort();
        }
      };

      await finished(transaction);
      this.#channel?.postMessage(this.subject);
    } catch {
      this.#refused();

      if (!numbered) number(this.comments);

      this.#changed();
    }

    if (this.#lost) this.#tell([id]);
  }

  async #write(change: (comments: IDBObjectStore) => void) {
    if (this.#db === undefined) return;

    try {
      const transaction = this.#db.transaction("comments", "readwrite");

      change(transaction.objectStore("comments"));

      const done = finished(transaction);

      // Sent on its way now, as the page may be going
      transaction.commit?.();
      await done;
      this.#channel?.postMessage(this.subject);
    } catch {
      this.#refused();
    }
  }

  async #put(...records: readonly Kept[]) {
    for (const kept of records) this.#kept.set(kept.comment.id, kept);

    await this.#commit(
      records.map(({ comment }) => comment.id),
      (comments) => {
        for (const kept of records) comments.put(kept);
      },
    );
  }

  async #delete(id: string) {
    this.#kept.delete(id);
    await this.#commit([id], (comments) => {
      comments.delete(id);
    });
  }

  // Says what's now in memory, then writes it
  async #commit(
    ids: readonly string[],
    write: (comments: IDBObjectStore) => void,
  ) {
    const told = this.#lost;

    if (told) this.#tell(ids);

    this.#changed();
    await this.#write(write);

    if (!told && this.#lost) this.#tell(ids);
  }

  // Passes changes to the other stores here, which storage no longer does
  #tell(ids: readonly string[]) {
    for (const store of this.#peers) {
      if (store === this) continue;

      for (const id of ids) {
        const kept = this.#kept.get(id);

        if (kept === undefined) store.#kept.delete(id);
        else store.#kept.set(id, kept);
      }

      store.state = "unavailable";
      store.#changed();
    }
  }

  #refused() {
    this.state = "unavailable";

    // A store made since storage was refused has missed what the others hold
    for (const store of this.#peers) {
      if (store === this || !store.#lost) continue;

      for (const [id, kept] of store.#kept) {
        if (!this.#kept.has(id)) this.#kept.set(id, kept);
      }
    }

    this.#changed();
  }

  #changed() {
    this.dispatchEvent(new Event("change"));
  }
}
