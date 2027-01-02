/**
 * The demo on the home page, at `/embeds/home/`: a made-up greenhouse app as a
 * website, a phone, a terminal and a desktop panel. One piece of state draws
 * all four, so a change in any of them shows in the rest.
 *
 * @module
 */
import "@timmo001/groundwork-tokens/themes.css";
import "./page.css";
import "@timmo001/groundwork-ui";
import { GwCheckbox } from "@timmo001/groundwork-ui/gw-checkbox.ts";
import { themeChoices } from "@timmo001/groundwork-tokens/choices";
import { pageTheme } from "@timmo001/groundwork-tokens/page";
import { joinStage } from "@timmo001/groundwork-tokens/stage";

type Mode = "light" | "dark";

interface Greenhouse {
  readonly done: readonly boolean[];
  readonly vent: number;
  /** Picked in the demo, until then the page's. */
  readonly theme: string | undefined;
  readonly mode: Mode | undefined;
}

interface Change {
  readonly next: Greenhouse;
  /** What changed, as `job-0`, `vent`, `theme` or `mode`. */
  readonly key: string;
}

const jobs = ["Tomatoes", "Beans", "Chillies"];

/** Today's made-up readings, on the hour from 07:00. */
const temperatures = [15, 16, 18, 21, 23, 25, 27, 28, 27, 24, 22, 19];
const firstHour = 7;

/** The chart's floor and ceiling. */
const coldest = 12;
const warmest = 30;

/** Where `degrees` sits on the chart, from 0 to 1. */
const height = (degrees: number) => (degrees - coldest) / (warmest - coldest);

const openHours = (vent: number) => {
  const hours = temperatures.flatMap((degrees, at) =>
    degrees > vent ? [firstHour + at] : [],
  );

  const from = hours[0];
  const to = hours.at(-1);

  return from === undefined || to === undefined
    ? "Vent stays shut"
    : `Vent open ${from}–${to + 1}`;
};

/** The chart in text: five rows of blocks, three characters an hour. */
const blocks = (vent: number) => {
  const rows = 5;
  const lines: Node[] = [];

  for (let row = rows - 1; row >= 0; row -= 1) {
    for (const degrees of temperatures) {
      const eighths = Math.round(height(degrees) * rows * 8) - row * 8;
      const block = " ▁▂▃▄▅▆▇█".charAt(Math.max(0, Math.min(8, eighths)));
      const cell = document.createElement(degrees > vent ? "b" : "span");

      cell.textContent = `${block}${block} `;
      lines.push(cell);
    }

    lines.push(document.createTextNode("\n"));
  }

  // Every third hour, under its column
  lines.push(
    document.createTextNode(
      temperatures
        .flatMap((_, at) =>
          at % 3 === 0 ? [String(firstHour + at).padEnd(9, " ")] : [],
        )
        .join(""),
    ),
  );

  return lines;
};

const themes = [
  { id: "bridge", name: "Bridge" },
  { id: "snag", name: "Snag" },
  { id: "survey", name: "Survey" },
  { id: "base", name: "Base" },
];

/** The demo's colors until the docs' header has a theme picked. */
const startTheme = "bridge";

const places = new Map([
  ["website", "the website"],
  ["phone", "the phone"],
  ["terminal", "the terminal"],
  ["panel", "the desktop panel"],
]);

pageTheme({
  // Its own keys, since the docs share the site's storage
  key: "groundwork-home-demo:theme",
  defaultTheme: "base",
  themes: themeChoices({ id: "base" }),
  followHost: true,
});

const root = document.documentElement;
const views = document.querySelector(".views");
const said = document.querySelector(".said");

if (!(views instanceof HTMLElement)) throw new Error("No .views");

const all = (selector: string, within: Element = views) =>
  [...within.querySelectorAll(selector)].filter(
    (element) => element instanceof HTMLElement,
  );

const closest = (from: Element, selector: string) => {
  const found = from.closest(selector);

  return found instanceof HTMLElement ? found : undefined;
};

let state: Greenhouse = {
  done: [true, false, false],
  vent: 24,
  theme: undefined,
  mode: undefined,
};

// The docs' header saves a pick under this, which the frame can read
const headerKey = "gw-docs-theme";

const theme = () => {
  if (state.theme) return state.theme;

  const page = root.dataset.gwTheme ?? "base";

  return page === "base" && localStorage.getItem(headerKey) === null
    ? startTheme
    : page;
};

const mode = (): Mode => {
  const set = state.mode ?? root.dataset.gwMode;

  if (set === "light" || set === "dark") return set;

  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const render = () => {
  views.dataset.gwTheme = theme();
  views.dataset.gwMode = mode();

  const count = state.done.filter(Boolean).length;
  const name = themes.find(({ id }) => id === theme())?.name ?? theme();

  for (const control of all("[data-job]")) {
    const done = state.done[Number(control.dataset.job)] === true;

    if (control instanceof GwCheckbox) control.checked = done;
    else control.setAttribute("aria-checked", String(done));
  }

  for (const element of all("[data-summary]")) {
    element.textContent = `${count} of ${jobs.length} watered`;
  }

  for (const element of all("[data-count]")) {
    element.textContent = `${count}/${jobs.length}`;
  }

  for (const element of all("[data-vent]")) {
    element.textContent = `${state.vent}°`;
  }

  const open = openHours(state.vent);
  const spoken = `Today's temperature, ${Math.min(...temperatures)}° to ${Math.max(...temperatures)}°. ${open.replace("–", " to ")}.`;

  for (const element of all("[data-open]")) element.textContent = open;

  for (const chart of all("[data-chart]")) {
    chart.setAttribute("aria-label", spoken);
    chart.style.setProperty("--limit", `${height(state.vent) * 100}%`);

    temperatures.forEach((degrees, at) => {
      const bar =
        chart.children[at] ?? chart.appendChild(document.createElement("i"));

      if (!(bar instanceof HTMLElement)) return;

      bar.style.setProperty("--h", `${height(degrees) * 100}%`);
      bar.toggleAttribute("data-over", degrees > state.vent);
    });
  }

  for (const plot of all("[data-blocks]")) {
    plot.setAttribute("aria-label", spoken);
    plot.replaceChildren(...blocks(state.vent));
  }

  for (const element of all("[data-theme-name]")) element.textContent = name;

  for (const element of all("[data-mode-name]")) element.textContent = mode();

  for (const button of all('[data-act="theme"]')) {
    const label = `Theme: ${name}. Switch theme`;

    if (button.localName === "gw-button") button.setAttribute("label", label);
    else {
      // Again the name starts with what the terminal's button shows
      button.setAttribute(
        "aria-label",
        button.closest(".term") ? `t ${name} theme. Switch theme` : label,
      );
    }
  }

  const other = mode() === "dark" ? "light" : "dark";

  for (const button of all('[data-act="mode"]')) {
    const label = `Switch to ${other} mode`;

    if (button.localName === "gw-button") button.setAttribute("label", label);
    else {
      // The terminal's button shows its key and mode, so the name keeps both
      button.setAttribute(
        "aria-label",
        button.closest(".term")
          ? `m ${mode()} mode. Switch to ${other}`
          : label,
      );
    }
  }
};

const marked = new Map<HTMLElement, ReturnType<typeof setTimeout>>();

const matching = (key: string) => {
  if (key.startsWith("job-")) return `[data-job="${key.slice(4)}"]`;

  if (key === "vent") return "[data-vent-row]";

  return `[data-act="${key}"]`;
};

// Shows where a change landed, the same in all four views
const mark = (key: string) => {
  for (const element of all(matching(key))) {
    clearTimeout(marked.get(element));
    element.dataset.changed = "";
    marked.set(
      element,
      setTimeout(() => delete element.dataset.changed, 1400),
    );
  }
};

const stage = joinStage<Change>({
  apply: ({ next, key }) => {
    // It came from another frame, so its shape is checked
    if (!Array.isArray(next?.done) || !Number.isFinite(next.vent)) return;

    state = next;
    render();
    mark(key);
  },
  first: async () => {
    const box = views.querySelector("gw-checkbox[data-job='1']");

    await customElements.whenDefined("gw-checkbox");

    return box?.querySelector("input") ?? box;
  },
});

const change = (
  from: Element,
  key: string,
  next: Partial<Greenhouse>,
  say: string,
) => {
  const view = closest(from, ".view");
  const place = places.get(view?.dataset.view ?? "") ?? "one view";
  const sentence = `${say}, from ${place}. All four follow.`;

  state = { ...state, ...next };
  render();
  mark(key);
  stage?.changed({ next: state, key }, sentence);

  if (!stage && said) said.textContent = sentence;
};

const toggle = (control: HTMLElement, done: boolean) => {
  const job = Number(control.dataset.job);

  change(
    control,
    `job-${job}`,
    { done: state.done.map((was, at) => (at === job ? done : was)) },
    `${jobs[job]} ${done ? "watered" : "not watered yet"}`,
  );
};

const act = (control: HTMLElement) => {
  switch (control.dataset.act) {
    case "down":
    case "up": {
      const step = control.dataset.act === "up" ? 1 : -1;
      const vent = Math.min(30, Math.max(16, state.vent + step));

      change(control, "vent", { vent }, `Vent opens at ${vent}°`);

      return;
    }

    case "theme": {
      const at = themes.findIndex(({ id }) => id === theme());
      const next = themes[(at + 1) % themes.length];

      if (!next) return;

      change(control, "theme", { theme: next.id }, `${next.name} theme`);

      return;
    }

    case "mode": {
      const next = mode() === "dark" ? "light" : "dark";

      change(
        control,
        "mode",
        { mode: next },
        `${next === "dark" ? "Dark" : "Light"} mode`,
      );
    }
  }
};

// The change comes from the input the element draws, which has updated it first
views.addEventListener("change", (event) => {
  const box =
    event.target instanceof Element
      ? closest(event.target, "gw-checkbox")
      : undefined;

  if (box instanceof GwCheckbox) toggle(box, box.checked);
});

views.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const job = closest(event.target, "button[data-job]");

  if (job) {
    toggle(job, job.getAttribute("aria-checked") !== "true");

    return;
  }

  const control = closest(event.target, "[data-act]");

  if (control) act(control);
});

// The keys the drawn terminal and panel would take, only while they have focus
for (const view of all(".term, .panel")) {
  view.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const focused = document.activeElement;

    if (!(focused instanceof HTMLElement)) return;

    const press = (name: string) => all(`[data-act="${name}"]`, view)[0];

    const pressed =
      event.key === "ArrowLeft"
        ? press("down")
        : event.key === "ArrowRight"
          ? press("up")
          : view.classList.contains("term") && event.key === "t"
            ? press("theme")
            : view.classList.contains("term") && event.key === "m"
              ? press("mode")
              : null;

    if (pressed) {
      event.preventDefault();
      act(pressed);

      return;
    }

    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;

    const rows = all("button[data-job]", view);
    const at = rows.indexOf(focused);

    if (at < 0) return;

    event.preventDefault();
    rows[
      (at + (event.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length
    ]?.focus();
  });
}

// The terminal's selected row follows the keyboard and the last press
for (const row of all(".term button[data-job]")) {
  row.addEventListener("focus", () => {
    for (const other of all(".term button[data-job]")) {
      other.toggleAttribute("data-cursor", other === row);
    }
  });
}

const takePageTheme = () => {
  state = { ...state, theme: undefined, mode: undefined };
  render();
};

// The page changing its own theme or mode takes the demo's pick back, also
// when its header picks the theme it already had
new MutationObserver(takePageTheme).observe(root, {
  attributeFilter: ["data-gw-theme", "data-gw-mode"],
});

addEventListener("storage", (event) => {
  if (event instanceof StorageEvent && event.key === headerKey) takePageTheme();
});

render();

stage?.ready();
