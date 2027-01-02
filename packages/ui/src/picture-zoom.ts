/**
 * `zoomPicture`, the zoom of a picture such as a camera's or a photo's: 25%
 * at a time up to 800%, or filling its surface, around the point under the
 * pointer. Ctrl and the wheel, a trackpad pinch or two fingers zoom it, and a
 * picture bigger than its surface moves around by dragging. Also the pure
 * steps it's built from, for an app that keeps a picture's view itself.
 * Docs: https://groundwork.timmo.dev/design/interfaces/zooming-a-picture
 *
 * @module
 */

/**
 * A picture's zoom: `"fill"` to cover its surface, else a scale of it shown
 * whole, and how far it's moved off center, as a share of the surface, so it
 * keeps its place on a surface of another size.
 */
export interface PictureView {
  readonly level: number | "fill";
  readonly pan: { readonly x: number; readonly y: number };
}

/** A picture shown whole, in the middle. */
export const wholePicture: PictureView = { level: 1, pan: { x: 0, y: 0 } };

/** How far a picture zooms in: 25% at a time, up to 800%. */
export const pictureZooms: readonly number[] = Array.from(
  { length: 29 },
  (_, index) => 1 + index / 4,
);

/** How near two scales are to count as the same, such as Fill and 100%. */
const slack = 0.01;

/** A width and height, in pixels. */
export interface PictureSize {
  readonly width: number;
  readonly height: number;
}

/** A point from the middle of a surface, as a share of it. */
export interface PicturePoint {
  readonly x: number;
  readonly y: number;
}

/**
 * Where a picture sits on its surface at a view: its scale from shown whole,
 * the scale that fills the surface, and how far it reaches past the surface
 * each way, as a share of it, which is how far it can move.
 */
export interface PicturePlace {
  readonly scale: number;
  readonly fillScale: number;
  readonly reachX: number;
  readonly reachY: number;
}

/**
 * Where a picture sits at `view` on a surface of `surface`'s size. Without
 * the picture's own size, it's taken as the surface's shape, so filling is
 * the same as whole.
 */
export const picturePlace = (
  view: PictureView,
  surface: PictureSize,
  picture: PictureSize = surface,
): PicturePlace => {
  const known =
    picture.width > 0 &&
    picture.height > 0 &&
    surface.width > 0 &&
    surface.height > 0;

  const across = known ? surface.width / picture.width : 1;
  const down = known ? surface.height / picture.height : 1;
  const fitted = Math.min(across, down);
  const fillScale = Math.max(across, down) / fitted;
  const scale = view.level === "fill" ? fillScale : view.level;

  return {
    scale,
    fillScale,
    reachX: known ? Math.max(0, (fitted * scale) / across - 1) / 2 : 0,
    reachY: known ? Math.max(0, (fitted * scale) / down - 1) / 2 : 0,
  };
};

/** Keeps a view's picture over its surface: it can't move past its edges. */
export const clampPicture = (
  view: PictureView,
  { reachX, reachY }: PicturePlace,
): PictureView => ({
  level: view.level,
  pan: {
    x: Math.min(Math.max(view.pan.x, -reachX), reachX),
    y: Math.min(Math.max(view.pan.y, -reachY), reachY),
  },
});

/**
 * Zooms to `next`, a scale or `"fill"`, keeping the point `at` where it is.
 * `place` is where the picture sits now, and `fillScale` is read from it.
 */
export const zoomPictureTo = (
  view: PictureView,
  next: number | "fill",
  place: PicturePlace,
  at: PicturePoint = { x: 0, y: 0 },
): PictureView => {
  const to =
    next === "fill"
      ? place.fillScale
      : Math.min(Math.max(next, 1), pictureZooms.at(-1) ?? 8);

  return {
    level: next === "fill" ? next : to,
    pan: {
      x: at.x - ((at.x - view.pan.x) / place.scale) * to,
      y: at.y - ((at.y - view.pan.y) / place.scale) * to,
    },
  };
};

/**
 * The view a step in or out from `view` goes to, around `at`, or `undefined`
 * at either end. Filling the surface is a step of its own where it isn't
 * the whole picture.
 */
export const zoomPictureStep = (
  view: PictureView,
  by: -1 | 1,
  place: PicturePlace,
  at?: PicturePoint,
) => {
  const { scale, fillScale } = place;

  const scaleOf = (step: number | "fill") =>
    step === "fill" ? fillScale : step;

  const steps = [...pictureZooms, "fill" as const]
    .filter((each) => each !== "fill" || fillScale > 1 + slack)
    .toSorted((a, b) => scaleOf(a) - scaleOf(b));

  const next =
    by > 0
      ? steps.find((each) => scaleOf(each) > scale + slack)
      : steps.filter((each) => scaleOf(each) < scale - slack).at(-1);

  return next === undefined ? undefined : zoomPictureTo(view, next, place, at);
};

/** Whether a view's picture is zoomed in past whole. */
export const pictureZoomed = (place: PicturePlace) => place.scale > 1 + slack;

/** The transform that shows a picture at a view on a surface of `surface`'s size. */
export const pictureTransform = (
  view: PictureView,
  place: PicturePlace,
  surface: PictureSize,
) =>
  Math.abs(place.scale - 1) <= slack
    ? ""
    : `translate(${view.pan.x * surface.width}px, ${view.pan.y * surface.height}px) scale(${place.scale})`;

/** What a press on a control over the picture is, which never moves it. */
const controls =
  "button, input, select, textarea, a[href], [role='button'], gw-button, gw-range, gw-switch, gw-input, gw-select, gw-control-bar, gw-popover";

/** How `zoomPicture` behaves. */
export interface ZoomPictureOptions {
  /** What moves and scales with the zoom, such as the video and a held frame. */
  readonly parts: () => ReadonlyArray<HTMLElement>;
  /**
   * The picture's own size as shown whole, for filling a surface of another
   * shape. Leave it out for a picture shown at its surface's shape.
   */
  readonly size?: () => PictureSize;
  /** The view to start at, such as one the app kept. Defaults to whole. */
  readonly view?: PictureView;
  /** Called when the view changes, for the app to keep or show it. */
  readonly onChange?: (view: PictureView, place: PicturePlace) => void;
  /**
   * Whether a gesture belongs to something else now, such as a drag that
   * steers a camera, so the zoom leaves it alone.
   */
  readonly stepsAside?: (gesture: "drag" | "wheel" | "pinch") => boolean;
  /** A selector for what a press on never moves the picture. Defaults to the controls. */
  readonly ignore?: string;
  /** How much of the wheel or a trackpad pinch makes a step. Defaults to `50`. */
  readonly wheelStep?: number;
}

/** A surface's zoom, from `zoomPicture`. */
export interface PictureZoom {
  /** The view now. */
  readonly view: () => PictureView;
  /** Where the picture sits now. */
  readonly place: () => PicturePlace;
  /** Shows a view, such as one kept from before. */
  readonly set: (view: PictureView) => void;
  /** Zooms a step in or out, around a point from the middle (the middle by default). */
  readonly step: (by: -1 | 1, at?: PicturePoint) => void;
  /** Zooms to a scale or `"fill"`, around a point. */
  readonly to: (next: number | "fill", at?: PicturePoint) => void;
  /** Back to the whole picture. */
  readonly whole: () => void;
  /** Shows the view again, after the surface or the picture changed size. */
  readonly show: () => void;
  /** Stops listening, leaving the picture as it is. */
  readonly stop: () => void;
}

/**
 * Zooms the picture on `surface`: Ctrl and the wheel, or a trackpad pinch,
 * step it around the pointer, two fingers pinch it, and a drag moves a
 * picture bigger than its surface. The surface gets `data-zoomed` while it's
 * zoomed in and `data-movable` while there's room to move it, for the app's
 * styles, such as `touch-action: none` and a grab cursor. The surface should
 * clip what reaches past it.
 */
export const zoomPicture = (
  surface: HTMLElement,
  options: ZoomPictureOptions,
): PictureZoom => {
  const ignore = options.ignore ?? controls;
  const wheelStep = options.wheelStep ?? 50;
  let view = options.view ?? wholePicture;

  const box = () => {
    const { width, height } = surface.getBoundingClientRect();

    return { width, height };
  };

  const placeOf = (at: PictureView) =>
    picturePlace(at, box(), options.size?.());

  const show = () => {
    const size = box();
    const place = placeOf(view);

    view = clampPicture(view, place);

    const transform = pictureTransform(view, place, size);

    for (const part of options.parts()) {
      part.style.transform = transform;
      part.style.transformOrigin = transform === "" ? "" : "center";
    }

    surface.toggleAttribute("data-zoomed", pictureZoomed(place));
    surface.toggleAttribute(
      "data-movable",
      place.reachX * size.width >= 1 || place.reachY * size.height >= 1,
    );
  };

  const set = (next: PictureView) => {
    view = next;
    show();
    options.onChange?.(view, placeOf(view));
  };

  /** A pointer's place from the middle of the surface, as a share of it. */
  const fromMiddle = (x: number, y: number): PicturePoint => {
    const rect = surface.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };

    return {
      x: (x - rect.left) / rect.width - 0.5,
      y: (y - rect.top) / rect.height - 0.5,
    };
  };

  const step = (by: -1 | 1, at?: PicturePoint) => {
    const next = zoomPictureStep(view, by, placeOf(view), at);

    if (next !== undefined) set(next);
  };

  const pressedControl = (event: Event) =>
    event
      .composedPath()
      .some((target) => target instanceof Element && target.matches(ignore));

  // Only Ctrl and the wheel, or a trackpad pinch, which browsers send as
  // that, zoom; a plain scroll scrolls the page. The small events of a notch
  // or a pinch add up to a step at a time
  let wheeled = 0;

  const onWheel = (event: WheelEvent) => {
    if (
      !event.ctrlKey ||
      options.stepsAside?.("wheel") === true ||
      pressedControl(event)
    ) {
      return;
    }

    event.preventDefault();
    // A line or a page of a mouse wheel is a step on its own
    wheeled += event.deltaMode === 0 ? event.deltaY : event.deltaY * wheelStep;

    if (Math.abs(wheeled) < wheelStep) return;

    step(wheeled < 0 ? 1 : -1, fromMiddle(event.clientX, event.clientY));
    wheeled = 0;
  };

  // The pointers down on the surface: one drags, two pinch
  const pointers = new Map<number, { x: number; y: number }>();

  let drag:
    | {
        readonly id: number;
        readonly x: number;
        readonly y: number;
        readonly view: PictureView;
      }
    | undefined;

  let pinch:
    | {
        readonly spread: number;
        readonly view: PictureView;
        readonly at: PicturePoint;
      }
    | undefined;

  const spreadOf = () => {
    const [a, b] = [...pointers.values()];

    return a === undefined || b === undefined
      ? undefined
      : { spread: Math.hypot(a.x - b.x, a.y - b.y), a, b };
  };

  const onPointerDown = (event: PointerEvent) => {
    if (pressedControl(event)) return;

    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const two = spreadOf();

    // A second finger ends a drag, whoever's the pinch is
    if (two !== undefined && drag !== undefined) {
      if (surface.hasPointerCapture(drag.id)) {
        surface.releasePointerCapture(drag.id);
      }

      drag = undefined;
      options.onChange?.(view, placeOf(view));
    }

    if (two !== undefined && options.stepsAside?.("pinch") !== true) {
      pinch = {
        spread: two.spread || 1,
        view,
        at: fromMiddle((two.a.x + two.b.x) / 2, (two.a.y + two.b.y) / 2),
      };

      return;
    }

    if (
      pointers.size > 1 ||
      event.button !== 0 ||
      !surface.hasAttribute("data-movable") ||
      options.stepsAside?.("drag") === true
    ) {
      return;
    }

    event.preventDefault();
    surface.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, view };
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return;

    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const two = spreadOf();

    if (pinch !== undefined && two !== undefined) {
      const start = pinch.view;
      const startPlace = placeOf(start);

      view = zoomPictureTo(
        start,
        (startPlace.scale * two.spread) / pinch.spread,
        startPlace,
        pinch.at,
      );
      show();

      return;
    }

    if (drag === undefined) return;

    const { width, height } = box();

    if (width === 0 || height === 0) return;

    view = {
      level: drag.view.level,
      pan: {
        x: drag.view.pan.x + (event.clientX - drag.x) / width,
        y: drag.view.pan.y + (event.clientY - drag.y) / height,
      },
    };
    show();
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;

    // A pinch ends with its fingers, rather than turning into a drag
    if (pointers.size > 0) return;

    if (drag !== undefined || pinch !== undefined) {
      drag = undefined;
      pinch = undefined;
      options.onChange?.(view, placeOf(view));
    }
  };

  // How far it can move follows the surface's size and the picture's, known
  // once its first frame is. Media events don't bubble, so the surface
  // listens as they pass down
  const resize = new ResizeObserver(() => show());
  const onMedia = () => show();

  surface.addEventListener("wheel", onWheel, { passive: false });
  surface.addEventListener("pointerdown", onPointerDown);
  surface.addEventListener("pointermove", onPointerMove);
  surface.addEventListener("pointerup", onPointerUp);
  surface.addEventListener("pointercancel", onPointerUp);
  surface.addEventListener("loadedmetadata", onMedia, { capture: true });
  surface.addEventListener("resize", onMedia, { capture: true });
  resize.observe(surface);
  show();

  return {
    view: () => view,
    place: () => placeOf(view),
    set,
    step,
    to: (next, at) => set(zoomPictureTo(view, next, placeOf(view), at)),
    whole: () => set(wholePicture),
    show,
    stop: () => {
      surface.removeEventListener("wheel", onWheel);
      surface.removeEventListener("pointerdown", onPointerDown);
      surface.removeEventListener("pointermove", onPointerMove);
      surface.removeEventListener("pointerup", onPointerUp);
      surface.removeEventListener("pointercancel", onPointerUp);
      surface.removeEventListener("loadedmetadata", onMedia, { capture: true });
      surface.removeEventListener("resize", onMedia, { capture: true });
      resize.disconnect();
    },
  };
};
