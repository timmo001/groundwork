/**
 * The messages between a docs landing page's stage and the demo frames on it,
 * and `joinStage`, the demo's side of them, so a demo never writes them by
 * hand. The page's side is docs-kit's `<DemoStage>`.
 *
 * Messages are plain objects sent with `postMessage` to the site's own origin.
 * Each side ignores one from another origin or window, with another `start`,
 * or of a `type` it doesn't know. There's no version number: fields may be
 * added, and a message whose meaning changes gets a new `type`.
 *
 * @module
 */

/** The query parameter naming a frame on a stage. */
export const stageParam = "gw-stage";

/**
 * The query parameter saying when a stage's run began, in milliseconds: the
 * same in every frame, and new after Reset.
 */
export const stageStartParam = "gw-stage-start";

/** What a demo sends the page. */
export type StageDemoMessage =
  | {
      /** The demo is drawn and can take changes. */
      readonly type: "gw-stage-ready";
      readonly start: number;
    }
  | {
      /** The visitor changed something in this frame. */
      readonly type: "gw-stage-change";
      readonly start: number;
      /** When the change was made, in milliseconds. */
      readonly at: number;
      /** The demo's own, passed on unread. */
      readonly change: unknown;
      /** One short plain sentence on what happened. */
      readonly say: string;
    };

/** What the page sends a demo. */
export type StagePageMessage<Change = unknown> =
  | {
      /** Another frame made this change, or the page did, with a quick jump. */
      readonly type: "gw-stage-apply";
      readonly start: number;
      readonly at: number;
      readonly change: Change;
      /** The frame missed it before it was ready. */
      readonly replay: boolean;
    }
  | {
      /** Show the first thing to press. */
      readonly type: "gw-stage-invite";
      readonly start: number;
    }
  | {
      /** Move the keyboard's focus to the first thing to press. */
      readonly type: "gw-stage-focus";
      readonly start: number;
    };

/** A control to ring or focus, which may be inside a shadow root. */
export type StageControl = Element | null | undefined | void;

export interface StageOptions<Change> {
  /**
   * Makes a change another frame made, or one of the page's quick jumps. Check
   * its shape if a wrong one could hurt: the page passes it on unread. Returns
   * the control it belongs to, to ring it briefly.
   */
  readonly apply: (
    change: Change,
    from: { readonly at: number; readonly replay: boolean },
  ) => StageControl | PromiseLike<StageControl>;
  /** The first thing to press. */
  readonly first: () => StageControl | PromiseLike<StageControl>;
}

export interface Stage<Change> {
  /** This frame's name, as the site picked it. */
  readonly name: string;
  /** When this run began: count made-up readings from it. */
  readonly start: number;
  /** Tells the page the demo is drawn and can take changes. */
  readonly ready: () => void;
  /**
   * Tells the page the visitor changed something here, with one short plain
   * sentence on what happened. A call made while `apply` is running is
   * dropped, as that change came from the page.
   */
  readonly changed: (change: Change, say: string, at?: number) => void;
  /** Stops listening and takes the rings away. */
  readonly leave: () => void;
}

const ringAttribute = "data-gw-stage-ring";

/** How long a control stays ringed after another frame changed it. */
const appliedRingMs = 1600;

// The invitation pulses a few times and then holds still
const ringStyles = `
[${ringAttribute}] {
  outline: 3px solid var(--gw-color-accent, Highlight) !important;
  outline-offset: 3px !important;
}

@media (prefers-reduced-motion: no-preference) {
  [${ringAttribute}="invite"] {
    animation: gw-stage-invite 1.4s ease-in-out 3;
  }
}

@keyframes gw-stage-invite {
  50% {
    box-shadow: 0 0 0 10px
      color-mix(in oklab, var(--gw-color-accent, Highlight) 35%, transparent);
  }
}
`;

/**
 * Joins the stage this demo is framed on, or returns `undefined` when it isn't
 * on one: opened by itself or in a plain frame.
 */
export const joinStage = <Change>(
  options: StageOptions<Change>,
): Stage<Change> | undefined => {
  const params = new URLSearchParams(location.search);
  const name = params.get(stageParam);
  // An empty one would read as 0, a run that began in 1970
  const start = Number(params.get(stageStartParam)?.trim() || Number.NaN);

  if (!name || !Number.isFinite(start) || window.parent === window) return;

  let sheet: CSSStyleSheet | undefined;
  let invited: Element | undefined;
  let used = false;
  let left = false;
  let applying = false;
  const ringing = new Map<Element, ReturnType<typeof setTimeout>>();

  const send = (message: StageDemoMessage) => {
    if (!left) window.parent.postMessage(message, location.origin);
  };

  // A style sheet reaches only its own root, so each one ringed in gets it
  const ring = (control: Element, kind: "applied" | "invite") => {
    const node = control.getRootNode();
    const root = node instanceof ShadowRoot ? node : document;

    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(ringStyles);
    }

    if (!root.adoptedStyleSheets.includes(sheet)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    }

    control.setAttribute(ringAttribute, kind);
  };

  const unring = (control: Element) => {
    clearTimeout(ringing.get(control));
    ringing.delete(control);
    control.removeAttribute(ringAttribute);
  };

  // After the first change anywhere, there's nothing left to invite
  const use = () => {
    used = true;

    if (invited) unring(invited);

    invited = undefined;
  };

  /** Runs `then` with the control, at once or once it's drawn. */
  const withControl = (
    found: StageControl | PromiseLike<StageControl>,
    then: (control: Element) => void,
  ) => {
    const take = (control: StageControl) => {
      if (control && !left) then(control);
    };

    if (found && "then" in found) {
      void found.then(take, (reason) => {
        console.error(
          "joinStage: the demo's `first` or `apply` promise failed",
          reason,
        );
      });
    } else {
      take(found);
    }
  };

  const listen = (event: MessageEvent) => {
    if (event.source !== window.parent || event.origin !== location.origin) {
      return;
    }

    // Only the parent's message, read as one. The change is the demo's own,
    // which `apply` checks
    const message: StagePageMessage<Change> | null = event.data;

    if (message?.start !== start) return;

    switch (message.type) {
      case "gw-stage-apply": {
        const { at, change } = message;
        const replay = message.replay === true;

        if (!Number.isFinite(at)) return;

        use();

        let found: StageControl | PromiseLike<StageControl>;

        applying = true;

        try {
          found = options.apply(change, { at, replay });
        } finally {
          applying = false;
        }

        // A replay is many changes at once, so none of them is ringed
        if (replay) return;

        withControl(found, (control) => {
          unring(control);
          ring(control, "applied");
          ringing.set(
            control,
            setTimeout(() => unring(control), appliedRingMs),
          );
        });

        return;
      }

      case "gw-stage-invite": {
        if (used) return;

        withControl(options.first(), (control) => {
          if (used) return;

          if (invited) unring(invited);

          invited = control;
          ring(control, "invite");
        });

        return;
      }

      case "gw-stage-focus": {
        withControl(options.first(), (control) => {
          // `focusVisible` shows the ring where the browser takes it
          const shown: FocusOptions & { focusVisible: boolean } = {
            focusVisible: true,
          };

          if (control instanceof HTMLElement || control instanceof SVGElement) {
            control.focus(shown);
          }
        });
      }
    }
  };

  window.addEventListener("message", listen);

  return {
    name,
    start,
    ready: () => send({ type: "gw-stage-ready", start }),
    changed: (change, say, at = Date.now()) => {
      if (applying) return;

      use();
      send({ type: "gw-stage-change", start, at, change, say });
    },
    leave: () => {
      left = true;
      window.removeEventListener("message", listen);

      for (const control of ringing.keys()) unring(control);

      use();
    },
  };
};
