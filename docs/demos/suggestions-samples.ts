/**
 * The app's half of the suggestions demo: it owns the grammar, `/` at the
 * start of the box for commands and `@` at the start of a word for people,
 * and puts the picked one into the box.
 *
 * @module
 */
import { type OptionItem, on } from "@timmo001/groundwork-ui";

const commands: readonly OptionItem[] = [
  { value: "restart", label: "/restart", description: "Restart the service" },
  { value: "status", label: "/status", description: "Show what's running" },
  { value: "logs", label: "/logs", description: "Read the latest log lines" },
  { value: "deploy", label: "/deploy", description: "Publish the current build" },
  { value: "help", label: "/help", description: "List every command" },
];

const people: readonly OptionItem[] = [
  { value: "ada", label: "Ada Lovelace" },
  { value: "grace", label: "Grace Hopper" },
  { value: "alan", label: "Alan Turing" },
  { value: "katherine", label: "Katherine Johnson" },
];

/** What's being typed before the caret, or `undefined` for ordinary text. */
const trigger = (box: HTMLTextAreaElement) => {
  const before = box.value.slice(0, box.selectionStart);
  const command = /^\/(\S*)$/.exec(before);

  if (command) return { sign: "/", from: 0, query: command[1] ?? "" };

  const mention = /(?<!\S)@(\S*)$/.exec(before);

  return mention
    ? { sign: "@", from: mention.index, query: mention[1] ?? "" }
    : undefined;
};

/** Wire the suggestions demo in one demo frame. */
export const fillSampleSuggestions = async (root: HTMLElement) => {
  const message = root.querySelector('gw-input[data-sample="suggestions"]');
  const suggestions = root.querySelector("gw-suggestions");

  if (!(message instanceof HTMLElement) || !suggestions) return;

  await customElements.whenDefined("gw-input");

  const box = root.querySelector("gw-input textarea");

  if (!(box instanceof HTMLTextAreaElement)) return;

  suggestions.field = box;

  // Where the trigger that Esc dismissed starts, so typing on doesn't reopen it
  let dismissed: number | undefined;

  const follow = () => {
    const found = trigger(box);

    if (!found) {
      dismissed = undefined;
      suggestions.close();

      return;
    }

    if (dismissed === found.from) return;

    suggestions.options = found.sign === "/" ? commands : people;
    suggestions.label = found.sign === "/" ? "Commands" : "People";
    suggestions.query = found.query;
    suggestions.show();
  };

  box.addEventListener("input", follow);
  // The caret moving out of a word, or back into it. A press elsewhere moves
  // the selection too, after it has closed the list
  box.addEventListener("selectionchange", () => {
    if (box.matches(":focus")) follow();
  });

  on(suggestions, "close", ({ detail: { reason } }) => {
    if (reason === "escape") dismissed = trigger(box)?.from;
  });

  on(suggestions, "select", ({ detail: { value } }) => {
    const found = trigger(box);

    if (!found) return;

    box.setRangeText(
      `${found.sign}${value} `,
      found.from,
      box.selectionStart,
      "end",
    );
  });
};
