/**
 * `steerDrag`, steering something that moves, such as a camera, by dragging
 * its picture: it turns the way the drag goes, faster the further it's
 * dragged, and stops when it's let go. Held arrow keys steer the same way.
 * Also `steerSpeed`, a drag's speed along one axis, and `steerDirection`, the
 * one way to go for something that turns one way at a time.
 * Docs: https://groundwork.timmo.dev/design/interfaces/steering
 *
 * @module
 */

/** How a drag's distance becomes a speed. */
export interface SteerReach {
  /** How near the start counts as still, as a share of full speed. Defaults to `0.06`. */
  readonly deadZone?: number;
  /** How far a drag goes for full speed, as a share of the surface. Defaults to `0.4`. */
  readonly fullReach?: number;
}

/**
 * A drag's offset along one axis, as a share of the surface, as a speed from
 * -1 to 1: still near the start, then slow at first, for small moves on a
 * long lens.
 */
export const steerSpeed = (
  offset: number,
  { deadZone = 0.06, fullReach = 0.4 }: SteerReach = {},
) => {
  const share = Math.min(1, Math.abs(offset) / fullReach);

  if (share < deadZone) return 0;

  return Math.sign(offset) * ((share - deadZone) / (1 - deadZone)) ** 1.5;
};

/** One way to go. */
export type SteerWay = "up" | "down" | "left" | "right";

/**
 * The one way a pan and tilt go, for something that turns one way at a time:
 * whichever is faster, or `undefined` when both are still.
 */
export const steerDirection = (
  pan: number,
  tilt: number,
): SteerWay | undefined => {
  if (pan === 0 && tilt === 0) return undefined;

  if (Math.abs(pan) >= Math.abs(tilt)) return pan < 0 ? "left" : "right";

  return tilt < 0 ? "up" : "down";
};

/** A drag's line, from where it was pressed to the pointer, in pixels on the surface. */
export interface SteerLine {
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
}

/** How `steerDrag` behaves. */
export interface SteerOptions extends SteerReach {
  /**
   * Called with where to steer, a pan and a tilt each from -1 to 1, right
   * and down positive: when it changes, at most every `every` milliseconds,
   * and again every `keepAlive` milliseconds while held.
   */
  readonly onSteer: (pan: number, tilt: number) => void;
  /** Called once when steering stops, after it was told to move. */
  readonly onStop: () => void;
  /** Called as a drag moves, and with `undefined` when it ends, to draw its line. */
  readonly onLine?: (line: SteerLine | undefined) => void;
  /** Whether steering is on now, such as while a Move mode is. Defaults to always. */
  readonly active?: () => boolean;
  /** A selector for what a press on never steers, such as the controls. */
  readonly ignore?: string;
  /** How fast the arrow keys steer, as a share of full speed. Defaults to `0.5`. */
  readonly keySpeed?: number;
  /** How often a change is sent at most, in milliseconds. Defaults to `200`. */
  readonly every?: number;
  /**
   * How often to say again to keep moving while held, in milliseconds, for
   * something that stops unless it's told again. Off by default.
   */
  readonly keepAlive?: number;
}

/** A surface's steering, from `steerDrag`. */
export interface Steering {
  /**
   * An arrow key pressed or let go, held ones steering together, such as up
   * and left. Whether it took the key, so the app can leave it be otherwise.
   */
  readonly key: (key: string, down: boolean) => boolean;
  /** Whether a drag or the keys are steering now. */
  readonly steering: () => boolean;
  /** Stops steering, as letting go does. */
  readonly halt: () => void;
  /** Stops listening, halting first. */
  readonly stop: () => void;
}

const arrows = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/**
 * Steers by dragging on `surface`, and with the arrow keys passed to `key`:
 * a drag from where it's pressed turns that way, faster the further it goes,
 * until it's let go. Leaving the window or hiding the page mid-drag stops it
 * too, so nothing is left turning. Give the surface `touch-action: none`
 * while it steers.
 */
export const steerDrag = (
  surface: HTMLElement,
  options: SteerOptions,
): Steering => {
  const every = options.every ?? 200;
  const keySpeed = options.keySpeed ?? 0.5;

  let wanted: { pan: number; tilt: number } | undefined;
  let sent: { pan: number; tilt: number; at: number } | undefined;
  let ticking: ReturnType<typeof setInterval> | undefined;

  let drag:
    { readonly id: number; readonly x: number; readonly y: number } | undefined;

  const held = new Set<string>();

  /** Sends where it's steering when that's changed, or again to keep it going. */
  const tick = () => {
    if (wanted === undefined) return;

    const since = sent === undefined ? Infinity : Date.now() - sent.at;

    const changed =
      sent === undefined ||
      sent.pan !== wanted.pan ||
      sent.tilt !== wanted.tilt;

    const keep = options.keepAlive !== undefined && since >= options.keepAlive;

    if ((changed && since >= every) || keep) {
      sent = { ...wanted, at: Date.now() };
      options.onSteer(wanted.pan, wanted.tilt);
    }
  };

  const aim = (pan: number, tilt: number) => {
    wanted = { pan, tilt };
    ticking ??= setInterval(tick, every / 2);
    tick();
  };

  const halt = () => {
    clearInterval(ticking);
    ticking = undefined;
    wanted = undefined;
    held.clear();

    if (drag !== undefined) {
      drag = undefined;
      options.onLine?.(undefined);
    }

    if (sent !== undefined) {
      sent = undefined;
      options.onStop();
    }
  };

  const ignored = (event: Event) =>
    options.ignore !== undefined &&
    event
      .composedPath()
      .some(
        (target) =>
          target instanceof Element &&
          options.ignore !== undefined &&
          target.matches(options.ignore),
      );

  const onPointerDown = (event: PointerEvent) => {
    if (
      options.active?.() === false ||
      drag !== undefined ||
      event.button !== 0 ||
      ignored(event)
    ) {
      return;
    }

    event.preventDefault();
    surface.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const onPointerMove = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId) return;

    const rect = surface.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0) return;

    options.onLine?.({
      from: { x: drag.x - rect.left, y: drag.y - rect.top },
      to: { x: event.clientX - rect.left, y: event.clientY - rect.top },
    });

    aim(
      steerSpeed((event.clientX - drag.x) / rect.width, options),
      steerSpeed((event.clientY - drag.y) / rect.height, options),
    );
  };

  const onPointerUp = (event: PointerEvent) => {
    if (drag?.id === event.pointerId) halt();
  };

  const onHidden = () => {
    if (document.hidden) halt();
  };

  surface.addEventListener("pointerdown", onPointerDown);
  surface.addEventListener("pointermove", onPointerMove);
  surface.addEventListener("pointerup", onPointerUp);
  surface.addEventListener("pointercancel", onPointerUp);
  surface.addEventListener("lostpointercapture", onPointerUp);
  window.addEventListener("blur", halt);
  document.addEventListener("visibilitychange", onHidden);

  const key = (pressed: string, down: boolean) => {
    if (!arrows.has(pressed) || options.active?.() === false) return false;

    if (down) held.add(pressed);
    else held.delete(pressed);

    const pan =
      (held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0);

    const tilt =
      (held.has("ArrowDown") ? 1 : 0) - (held.has("ArrowUp") ? 1 : 0);

    if (pan === 0 && tilt === 0) {
      if (drag === undefined) halt();
    } else {
      aim(pan * keySpeed, tilt * keySpeed);
    }

    return true;
  };

  return {
    key,
    steering: () => wanted !== undefined,
    halt,
    stop: () => {
      halt();
      surface.removeEventListener("pointerdown", onPointerDown);
      surface.removeEventListener("pointermove", onPointerMove);
      surface.removeEventListener("pointerup", onPointerUp);
      surface.removeEventListener("pointercancel", onPointerUp);
      surface.removeEventListener("lostpointercapture", onPointerUp);
      window.removeEventListener("blur", halt);
      document.removeEventListener("visibilitychange", onHidden);
    },
  };
};
