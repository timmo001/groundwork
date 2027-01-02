/**
 * The page's side of the stage messages for `<DemoStage>`: which frames are
 * ready, the changes of this run, and who hears each. Kept apart from the
 * page so its rules can be tested. A Reset makes a new one, with a new
 * `start`, so a late message from the old frames does nothing.
 *
 * @module
 */
import type {
  StageDemoMessage,
  StagePageMessage,
} from "@timmo001/groundwork-tokens/stage";

export interface StageHostOptions<Frame> {
  readonly origin: string;
  readonly start: number;
  readonly frames: readonly Frame[];
  /** The frame asked to show the first thing to press. */
  readonly lead: Frame;
  /** The window a frame's messages come from now. */
  readonly windowOf: (frame: Frame) => object | null;
  readonly send: (frame: Frame, message: StagePageMessage) => void;
  readonly onReady: (frame: Frame) => void;
  /** Something was changed, with the demo's sentence on it. */
  readonly onChange: (say: string) => void;
}

/** A `message` event, as far as the rules read it. */
export interface StageEvent {
  readonly data: StageDemoMessage | null;
  readonly source: object | null;
  readonly origin: string;
}

/** A change of this run, made in a frame or by the page itself. */
type Made = Pick<
  Extract<StageDemoMessage, { type: "gw-stage-change" }>,
  "at" | "change"
>;

export const stageHost = <Frame>(options: StageHostOptions<Frame>) => {
  const { start, lead, send } = options;
  const ready = new Set<Frame>();
  const log: Made[] = [];
  let focusWanted = false;

  const focus = () => {
    focusWanted = !ready.has(lead);

    if (!focusWanted) send(lead, { type: "gw-stage-focus", start });
  };

  // A frame that loads late or again hears what it missed, oldest first
  const welcome = (frame: Frame) => {
    ready.add(frame);
    options.onReady(frame);

    const missed = log.slice().sort((a, b) => a.at - b.at);

    for (const { at, change } of missed) {
      send(frame, {
        type: "gw-stage-apply",
        start,
        at,
        change,
        replay: true,
      });
    }

    if (frame !== lead) return;

    if (log.length === 0) send(frame, { type: "gw-stage-invite", start });

    if (focusWanted) focus();
  };

  // Without `from`, the change is the page's and every ready frame hears it
  const share = (made: Made, from?: Frame) => {
    const { at, change } = made;

    log.push(made);

    for (const frame of ready) {
      if (frame !== from) {
        send(frame, {
          type: "gw-stage-apply",
          start,
          at,
          change,
          replay: false,
        });
      }
    }
  };

  return {
    receive: ({ data, source, origin }: StageEvent) => {
      if (origin !== options.origin || source === null) return;

      const from = options.frames.find(
        (frame) => options.windowOf(frame) === source,
      );

      if (from === undefined || data?.start !== start) return;

      switch (data.type) {
        case "gw-stage-ready":
          welcome(from);

          return;

        case "gw-stage-change":
          if (!Number.isFinite(data.at)) return;

          share(data, from);
          options.onChange(String(data.say));
      }
    },
    /** Makes a change of the page's own, as a quick jump does. */
    jump: (change: Made["change"], at = Date.now()) => {
      share({ at, change });
    },
    /** A frame is going away, to load again: send it nothing until ready. */
    dropped: (frame: Frame) => {
      ready.delete(frame);
    },
    /** Focus the first thing to press, now or once the lead is ready. */
    focus,
  };
};
