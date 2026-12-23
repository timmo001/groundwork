/**
 * Copying text to the clipboard with the feedback a Copy button gives:
 * what happened for a moment, then its label again. `gw-copy` and `gw-code`
 * share it, so both read and time the same.
 *
 * @module
 */

// MDI's content-copy and check
export const copyIcon =
  "M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z";

export const copiedIcon =
  "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z";

/** How long a Copy button says what happened before it's back. */
export const copiedFor = 2000;

/** What a Copy button shows: its label, or what just happened. */
export type CopyState = "idle" | "copied" | "failed";

/**
 * The open modal dialogs, those in shadow roots too: the rest of the page is
 * inert under one, so nothing there can be selected.
 */
const modalDialogs = (root: Document | ShadowRoot): Element[] =>
  Array.from(root.querySelectorAll("*")).flatMap((element) => [
    ...(element.matches("dialog:modal") ? [element] : []),
    ...(element.shadowRoot === null ? [] : modalDialogs(element.shadowRoot)),
  ]);

/**
 * Runs `copy` with something selected, as WebKit needs, then puts the
 * person's selection and the cursor in their field back.
 */
const whileSelecting = (copy: () => boolean) => {
  let focused = document.activeElement;

  while (focused?.shadowRoot?.activeElement) {
    focused = focused.shadowRoot.activeElement;
  }

  const field =
    focused instanceof HTMLInputElement ||
    focused instanceof HTMLTextAreaElement
      ? focused
      : undefined;

  const start = field?.selectionStart ?? null;
  const end = field?.selectionEnd ?? null;
  const direction = field?.selectionDirection ?? undefined;
  const selection = getSelection();

  if (selection === null) return false;

  const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;
  const root = focused?.getRootNode();

  // The selection names only the host for a cursor in a shadow root's
  // editable text
  const inside =
    field === undefined &&
    root instanceof ShadowRoot &&
    "getComposedRanges" in selection
      ? selection.getComposedRanges({ shadowRoots: [root] })[0]
      : undefined;

  const mark = document.createElement("span");

  mark.textContent = "copy";
  mark.ariaHidden = "true";
  mark.style.cssText =
    "position:fixed;top:0;opacity:0;user-select:text;-webkit-user-select:text";

  try {
    // Only a place inside the top dialog works, and which one is on top can't
    // be asked, so each is tried
    return [...modalDialogs(document), document.body].some((place) => {
      place.append(mark);
      selection.selectAllChildren(mark);

      return copy();
    });
  } finally {
    mark.remove();

    if (inside !== undefined) {
      selection.setBaseAndExtent(
        inside.startContainer,
        inside.startOffset,
        inside.endContainer,
        inside.endOffset,
      );
    } else if (anchorNode === null || focusNode === null) {
      selection.removeAllRanges();
    } else {
      selection.setBaseAndExtent(
        anchorNode,
        anchorOffset,
        focusNode,
        focusOffset,
      );
    }

    if (start !== null && end !== null) {
      field?.setSelectionRange(start, end, direction);
    }
  }
};

/**
 * Copies through the `copy` event, which needs no clipboard access but does
 * need the press: call it before anything is awaited.
 */
const copyByCommand = (text: string) => {
  let heard = false;

  const listen = (event: ClipboardEvent) => {
    event.clipboardData?.setData("text/plain", text);
    event.preventDefault();
    event.stopImmediatePropagation();
    heard = event.clipboardData !== null;
  };

  // Marked deprecated, and still the only way to copy without
  // `navigator.clipboard`
  const run = () => {
    heard = false;

    return document.execCommand("copy") && heard;
  };

  // On the window, so it runs before the page's own on the document
  window.addEventListener("copy", listen, true);

  try {
    // WebKit reports nothing copied, or sends no event, with nothing selected
    return run() || whileSelecting(run);
  } finally {
    window.removeEventListener("copy", listen, true);
  }
};

/**
 * Copies text, and resolves with whether it worked. It never throws and shows
 * nothing, for an app that says what happened itself. Call it straight from a
 * press: without `navigator.clipboard`, such as over plain HTTP, the browser
 * only copies then.
 */
export const copyText = async (text: string) => {
  try {
    if (navigator.clipboard !== undefined) {
      try {
        await navigator.clipboard.writeText(text);

        return true;
      } catch {
        // Refused, so the fallback gets a go
      }
    }

    return copyByCommand(text);
  } catch {
    return false;
  }
};

/**
 * Copies text and holds what happened for `copiedFor`, calling `show` each
 * time that changes.
 */
export class CopyFeedback {
  state: CopyState = "idle";

  readonly #show: (state: CopyState) => void;

  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor(show: (state: CopyState) => void) {
    this.#show = show;
  }

  /** Copies the text, and resolves with whether it worked. */
  async copy(text: string) {
    const copied = await copyText(text);

    this.#set(copied ? "copied" : "failed");
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#set("idle"), copiedFor);

    return copied;
  }

  #set(state: CopyState) {
    this.state = state;
    this.#show(state);
  }
}
