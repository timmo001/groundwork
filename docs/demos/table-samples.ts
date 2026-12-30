/**
 * Sample rows for the table demos, so they show what a long table does:
 * windowing, pinned group headings and loading more as it scrolls. A
 * `gw-table` with `data-sample` gets that sample's columns and first rows,
 * and with `data-pages` the demo frame stands in for a server, answering each
 * `more` with the next page after a moment. With `data-filter`, a `gw-filter`
 * of that id narrows its rows.
 *
 * @module
 */
import {
  h,
  menuMoreIcon,
  on,
  type GwTable,
  type TableColumn,
  type TableFilter,
  type TableRow,
} from "@timmo001/groundwork-ui";
import { Match } from "effect";

/** How long a page takes to "load", so its skeleton rows show. */
const loadTime = 1200;

const names = [
  "firefox",
  "Hyprland",
  "opencode",
  "pipewire",
  "bun",
  "waybar",
  "ghostty",
  "node",
  "systemd",
  "dbus-broker",
  "wireplumber",
  "mako",
  "nvim",
  "ssh-agent",
  "docker",
  "postgres",
];

const jobs = ["CI", "Watch", "Sync", "Bump", "Heal", "Dotfiles", "Releases"];

const states = ["Succeeded", "Succeeded", "Succeeded", "Failed", "Skipped"];

const summaries = [
  "All repositories are green",
  "Added commits to the inbox",
  "Every copy is current",
  "Bumped a dependency and opened a pull request",
  "Fixed a failing check after a dependency update, with the fix pushed to its own branch for review",
  "Nothing to do",
];

/** A process list: one long, flat page. */
const processes = {
  columns: [
    { id: "name", header: "Name", wide: true },
    { id: "pid", header: "PID", numeric: true },
    { id: "cpu", header: "CPU %", numeric: true },
    { id: "memory", header: "Memory MB", numeric: true },
  ] satisfies TableColumn[],
  page: (index: number): TableRow[] =>
    index > 0
      ? []
      : Array.from({ length: 60 }, (_, at) => ({
          pid: 900 + at * 37,
          name: `${names[at % names.length]}${at < names.length ? "" : ` (${Math.floor(at / names.length) + 1})`}`,
          cpu: Math.round(((at * 7919) % 2500) / 10) / 10,
          memory: 20 + ((at * 104_729) % 1900),
        })),
};

const dayLabel = (day: number) =>
  Match.value(day).pipe(
    Match.when(0, () => "Today"),
    Match.when(1, () => "Yesterday"),
    Match.orElse(() => `${day} days ago`),
  );

/** A job's runs, newest first, grouped by day and paged as a server would. */
const runs = {
  columns: [
    { id: "state", header: "State" },
    { id: "job", header: "Job" },
    { id: "summary", header: "What it did", wide: true },
    { id: "took", header: "Took (s)", numeric: true },
    {
      id: "day",
      header: "Day",
      groupLabel: (value) => dayLabel(Number(value)),
    },
  ] satisfies TableColumn[],
  page: (index: number): TableRow[] =>
    Array.from({ length: 30 }, (_, at) => {
      const run = index * 30 + at;

      return {
        id: run,
        state: states[run % states.length] ?? "",
        job: jobs[(run * 3) % jobs.length] ?? "",
        summary: summaries[(run * 5) % summaries.length] ?? "",
        took: 4 + ((run * 13) % 90),
        day: Math.floor(run / 22),
      };
    }),
};

const regions = ["north", "south", "east", "west"];

const firmware = ["2.14.0", "2.14.1", "2.15.0-rc.2", "3.0.0"];

const roles = ["Gateway", "Sensor hub", "Camera", "Thermostat", "Light bridge"];

/** A device inventory, wide enough to scroll sideways and long enough to resize. */
const devices = {
  columns: [
    { id: "name", header: "Device", wide: true, pinned: true },
    { id: "identifier", header: "Hardware identifier" },
    { id: "role", header: "Role" },
    { id: "region", header: "Region" },
    { id: "firmware", header: "Firmware version" },
    { id: "address", header: "Network address" },
    { id: "uptime", header: "Uptime (hours)", numeric: true },
    { id: "signal", header: "Signal (dBm)", numeric: true },
  ] satisfies TableColumn[],
  page: (index: number): TableRow[] =>
    index > 0
      ? []
      : Array.from({ length: 24 }, (_, at) => ({
          id: at,
          name: `${roles[at % roles.length]} ${Math.floor(at / roles.length) + 1}`,
          identifier: `hw-${(at * 7919 + 100_003).toString(16)}-${(at * 104_729 + 65_537).toString(16)}-rev${(at % 4) + 1}`,
          role: roles[at % roles.length] ?? "",
          region: regions[(at * 3) % regions.length] ?? "",
          firmware: firmware[(at * 5) % firmware.length] ?? "",
          address: `10.${at % 4}.${(at * 13) % 250}.${(at * 29) % 250}`,
          uptime: 12 + ((at * 977) % 4000),
          signal: -35 - ((at * 11) % 50),
        })),
};

const hostRows = [
  {
    name: "desktop",
    state: "Online",
    cpu: 12.4,
    memory: 18.2,
    address: "10.0.0.10",
  },
  {
    name: "laptop",
    state: "Updating",
    cpu: 64.1,
    memory: 9.8,
    address: "10.0.0.11",
  },
  {
    name: "server",
    state: "Online",
    cpu: 31.7,
    memory: 41.5,
    address: "10.0.0.2",
  },
  { name: "nas", state: "Online", cpu: 4.2, memory: 6.1, address: "10.0.0.3" },
  {
    name: "printer",
    state: "Offline",
    cpu: 0,
    memory: 0.1,
    address: "10.0.0.40",
  },
  {
    name: "garage-pi",
    state: "Online",
    cpu: 22.9,
    memory: 0.6,
    address: "10.0.0.51",
  },
];

const stateTones = new Map([
  ["Online", "success"],
  ["Updating", "warning"],
  ["Offline", "danger"],
]);

/** A few hosts, with cells drawn as a link and a chip. */
const hosts = {
  columns: [
    {
      id: "name",
      header: "Host",
      wide: true,
      cell: (row) =>
        h("a", { href: `#host-${String(row.name)}` }, String(row.name)),
    },
    {
      id: "state",
      header: "State",
      cell: (row) =>
        h(
          "gw-chip",
          {
            tone: stateTones.get(String(row.state)) ?? "neutral",
            size: "small",
          },
          String(row.state),
        ),
    },
    { id: "cpu", header: "CPU %", numeric: true },
    { id: "memory", header: "Memory GB", numeric: true },
    { id: "address", header: "Address", sortable: false, searchable: false },
  ] satisfies TableColumn[],
  page: (index: number): TableRow[] => (index > 0 ? [] : hostRows),
};

const levels = ["Info", "Info", "Info", "Warning", "Info", "Error"];

const messages = [
  "Started the sync",
  "Copied 14 files",
  "Skipped a file that hasn't changed",
  "Retrying a slow request",
  "Finished the sync",
  "Lost the connection to the server",
];

/** A log, newest first, paged as a server would. */
const log = {
  columns: [
    { id: "time", header: "Time" },
    { id: "level", header: "Level" },
    { id: "message", header: "Message", wide: true },
  ] satisfies TableColumn[],
  page: (index: number): TableRow[] =>
    Array.from({ length: 25 }, (_, at) => {
      const line = index * 25 + at;
      const minutes = 12 * 60 - line * 3;

      return {
        id: line,
        time: `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
        level: levels[line % levels.length] ?? "",
        message: messages[(line * 5) % messages.length] ?? "",
      };
    }),
};

/** How often the live demo's services report, while its switch is on. */
const reportEvery = 2000;

const serviceNames = ["backup", "indexer", "mailer", "proxy", "scheduler"];

const serviceRows = (report: number): TableRow[] =>
  serviceNames.map((name, at) => ({
    name,
    cpu: ((at * 137 + report * 29) % 400) / 10,
    requests: 1200 + at * 310 + report * (at + 3),
  }));

/** Services that report again and again, with controls that stay put as they do. */
const services = {
  columns: [
    { id: "name", header: "Service", wide: true, pinned: true },
    { id: "cpu", header: "CPU %", numeric: true },
    { id: "requests", header: "Requests", numeric: true },
    {
      id: "watch",
      header: "Watch",
      sortable: false,
      // The switch it made last time is returned as it is, so it keeps the
      // focus, its slide and whether it's on
      cell: (row, shown) =>
        shown ??
        h("gw-switch", {
          label: `Watch ${String(row.name)}`,
          "label-hidden": true,
        }),
    },
    {
      id: "actions",
      header: "Actions",
      sortable: false,
      cell: (row, shown) => {
        if (shown !== undefined) return shown;

        const button = h("gw-menu-button", {
          label: `${String(row.name)} actions`,
          icon: menuMoreIcon,
          labels: "hide",
          size: "small",
          appearance: "plain",
        });

        button.items = [
          { value: "restart", label: "Restart" },
          { value: "stop", label: "Stop" },
        ];

        return button;
      },
    },
  ] satisfies TableColumn[],
  page: (index: number): TableRow[] => (index > 0 ? [] : serviceRows(0)),
};

const automationRows = [
  {
    name: "Daily summary",
    owner: "General",
    on: true,
    trigger: "At 07:00 · By hand",
    last: "48m ago",
    next: "in 10h",
    state: "",
  },
  {
    name: "Decision check",
    owner: "General",
    on: true,
    trigger: "At 08:00, only on Monday · By hand",
    last: "36h ago",
    next: "in 5d",
    state: "",
  },
  {
    name: "Docs drift",
    owner: "General",
    on: true,
    trigger: "At 09:00, only on Monday · By hand",
    last: "35h ago",
    next: "in 5d",
    state: "",
  },
  {
    name: "timmo.dev: update with latest releases",
    owner: "General",
    on: false,
    trigger: "At 08:00, only on Saturday · Release published",
    last: "Never",
    next: "No next run",
    state: "",
  },
  {
    name: "Branch drift",
    owner: "By repository",
    on: true,
    trigger: "GitHub push · By hand",
    last: "1h ago",
    next: "No next run",
    state: "",
  },
  {
    name: "Security alerts",
    owner: "By repository",
    on: true,
    trigger: "At 04:00 · Dependabot alert · By hand",
    last: "16h ago",
    next: "in 7h",
    state: "Failing",
  },
  {
    name: "Wiki filing",
    owner: "Upkeep",
    on: true,
    trigger: "At 10 minutes past the hour",
    last: "4m ago",
    next: "in 55m",
    state: "",
  },
];

/** Automations, with long triggers that give way and a switch on each. */
const automations = {
  columns: [
    { id: "name", header: "Automation", wide: true, shrink: true },
    { id: "trigger", header: "Trigger", shrink: true, foldInto: "name" },
    {
      id: "on",
      header: "On",
      searchable: false,
      cell: (row, shown) => {
        const toggle =
          shown instanceof HTMLElement
            ? shown
            : h("gw-switch", { "label-hidden": true });

        toggle.setAttribute("label", `${String(row.name)} on`);
        toggle.toggleAttribute("checked", row.on === true);

        return toggle;
      },
    },
    { id: "last", header: "Last run", numeric: true },
    { id: "next", header: "Next run", numeric: true, foldInto: "last" },
    {
      id: "owner",
      header: "Coordinator",
      // How many of the group's rows are failing, beside its name
      groupExtra: (rows, shown) => {
        const failing = rows.filter((row) => row.state === "Failing").length;

        if (failing === 0) return undefined;

        const chip =
          shown instanceof HTMLElement
            ? shown
            : h("gw-chip", { tone: "danger" });

        chip.textContent = `${failing} failing`;

        return chip;
      },
    },
  ] satisfies TableColumn[],
  page: (index: number): TableRow[] => (index > 0 ? [] : automationRows),
};

// name, coordinator, state flags, triggers, what they say, last run, result and next run
const listed = [
  [
    "[HA] Hass removal status",
    "General",
    "on imported",
    "hand",
    "By hand",
    "Never",
    "",
    "No next run",
  ],
  [
    "Daily summary",
    "General",
    "on",
    "schedule hand",
    "At 07:00 · By hand",
    "48m ago",
    "ok",
    "in 10h",
  ],
  [
    "Decision check",
    "General",
    "on",
    "schedule hand",
    "At 08:00, only on Monday · By hand",
    "36h ago",
    "",
    "in 5d",
  ],
  [
    "Docs drift",
    "General",
    "on imported",
    "schedule hand",
    "At 09:00, only on Monday · By hand",
    "35h ago",
    "",
    "in 5d",
  ],
  [
    "GitHub activity",
    "General",
    "on",
    "schedule hand",
    "At 30 minutes past the hour · By hand",
    "5d ago",
    "ok",
    "in 15m",
  ],
  [
    "Update with latest releases",
    "General",
    "off imported",
    "schedule event",
    "At 08:00, only on Saturday · Release published",
    "Never",
    "",
    "No next run",
  ],
  [
    "Triage: find critical bugs",
    "General",
    "on imported",
    "schedule hand",
    "At 09:00, only on Friday · By hand",
    "4d ago",
    "",
    "in 2d",
  ],
  [
    "Sweep",
    "Groundwork",
    "on",
    "schedule hand",
    "At 10:00, only on Tuesday · By hand",
    "10h ago",
    "held",
    "in 6d",
  ],
  [
    "Labels",
    "Groundwork",
    "on",
    "event",
    "GitHub label · Repository inducted",
    "6d ago",
    "ok",
    "No next run",
  ],
  [
    "Sync",
    "Groundwork",
    "on",
    "schedule",
    "At 15 minutes past the hour, every hour",
    "5d ago",
    "ok",
    "in 4h",
  ],
  [
    "Find critical bugs",
    "Home Assistant",
    "on imported",
    "schedule hand",
    "At 09:00, only on Friday · By hand",
    "4d ago",
    "",
    "in 2d",
  ],
  [
    "Monthly release notes",
    "Home Assistant",
    "on imported",
    "schedule hand",
    "At 09:00, on day 1 of the month · By hand",
    "Never",
    "",
    "in 2d",
  ],
  [
    "Shepherd sweep",
    "Upkeep",
    "off",
    "schedule hand",
    "At 5 minutes past the hour · By hand",
    "4h ago",
    "ok",
    "No next run",
  ],
  [
    "Security alerts",
    "Upkeep",
    "on failing",
    "schedule event hand",
    "At 04:00 · Dependabot alert · By hand",
    "16h ago",
    "",
    "in 7h",
  ],
  [
    "Triage to fix proposal",
    "By repository",
    "off imported",
    "schedule event",
    "Every hour · Triage issue opened",
    "Never",
    "",
    "No next run",
  ],
  [
    "Branch drift",
    "By repository",
    "on",
    "event hand",
    "GitHub push · By hand",
    "1h ago",
    "ok",
    "No next run",
  ],
] as const;

const listedRows = listed.map(
  ([name, owner, status, kinds, trigger, last, result, next]) => ({
    name,
    owner,
    status,
    kinds,
    trigger,
    last,
    result,
    next,
  }),
);

/** The words of a cell's value, such as a row's state flags. */
const words = (value: TableRow[string]) => String(value).split(" ");

/**
 * A cell's text with a chip after it, kept while the row stands. The text is
 * what a narrow column cuts off, so the chip stays. `display` says when the
 * chip shows as a column folds.
 */
const withChip = (
  shown: Node | string | undefined,
  text: string,
  chip: string,
  tone: "success" | "warning",
  display = "contents",
) => {
  const line =
    shown instanceof HTMLElement
      ? shown
      : h("span", {
          style: "display: flex; align-items: center; gap: 0.5rem",
        });

  line.replaceChildren(
    h(
      "span",
      {
        style:
          "overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0",
      },
      text,
    ),
    ...(chip === ""
      ? []
      : [
          h(
            "span",
            { style: `display: ${display}` },
            h("gw-chip", { tone, size: "small", style: "flex: none" }, chip),
          ),
        ]),
  );

  return line;
};

/**
 * A folded line's text with a chip before it, the chip showing only while the
 * column is folded.
 */
const withFoldedChip = (
  shown: Node | string | undefined,
  text: string,
  chip: string,
) => {
  const line = shown instanceof HTMLElement ? shown : h("span", {});

  line.replaceChildren(
    ...(chip === ""
      ? []
      : [
          h(
            "span",
            { style: "display: var(--gw-table-if-folded, none)" },
            h(
              "gw-chip",
              {
                tone: "warning",
                size: "small",
                style: "margin-inline-end: 0.125rem",
              },
              chip,
            ),
            " ",
          ),
        ]),
    text,
  );

  return line;
};

const imported = (row: TableRow) =>
  words(row.status).includes("imported") ? "Imported" : "";

/** Automations with quick filters over them, grouped by coordinator. */
const filtered = {
  columns: [
    {
      id: "status",
      header: "On",
      searchable: false,
      sortable: false,
      cell: (row, shown) => {
        const toggle =
          shown instanceof HTMLElement
            ? shown
            : h("gw-switch", { "label-hidden": true });

        toggle.setAttribute("label", `${String(row.name)} on`);
        toggle.toggleAttribute("checked", words(row.status).includes("on"));

        return toggle;
      },
    },
    {
      id: "name",
      header: "Automation",
      rowName: true,
      wide: true,
      shrink: true,
      cell: (row, shown) =>
        withChip(
          shown,
          String(row.name),
          imported(row),
          "warning",
          // Folded, it goes on the trigger's line, so the name has this one
          "var(--gw-table-if-unfolded, contents)",
        ),
    },
    {
      id: "trigger",
      header: "Trigger",
      // Gives way ahead of the name, which keeps most of itself
      shrink: 2.5,
      foldInto: "name",
      cell: (row, shown) =>
        withFoldedChip(shown, String(row.trigger), imported(row)),
    },
    {
      id: "last",
      header: "Last run",
      cell: (row, shown) =>
        withChip(
          shown,
          String(row.last),
          String(row.result),
          row.result === "held" ? "warning" : "success",
        ),
    },
    { id: "next", header: "Next run", foldInto: "last" },
    { id: "owner", header: "Coordinator" },
  ] satisfies TableColumn[],
  filters: [
    {
      id: "owner",
      label: "Coordinator",
      as: "select",
      allLabel: "Every coordinator",
    },
    {
      id: "status",
      label: "State",
      choices: [
        { value: "on", label: "On" },
        { value: "off", label: "Off" },
        { value: "imported", label: "Imported" },
        { value: "failing", label: "Failing" },
        { value: "parked", label: "Parked" },
      ],
      match: (row) => words(row.status),
    },
    {
      id: "kinds",
      label: "Trigger",
      choices: [
        { value: "schedule", label: "Schedule" },
        { value: "event", label: "Event" },
        { value: "hand", label: "By hand" },
      ],
      match: (row) => words(row.kinds),
    },
  ] satisfies TableFilter[],
  page: (index: number): TableRow[] => (index > 0 ? [] : listedRows),
};

const samples = {
  filtered,
  processes,
  runs,
  devices,
  hosts,
  log,
  services,
  automations,
} as const;

const isSample = (name: string): name is keyof typeof samples =>
  Object.hasOwn(samples, name);

/**
 * Fills each sample table in `root` with its first page and, with
 * `data-pages`, loads the next on each `more` until there are that many.
 * `loaded` reports each page as it comes in.
 */
export const fillSampleTables = (
  root: HTMLElement,
  loaded: (table: GwTable, page: number) => void,
) => {
  for (const table of root.querySelectorAll("gw-table")) {
    const name = table.dataset.sample ?? "";

    if (!isSample(name)) continue;

    const sample = samples[name];
    const pages = Number(table.dataset.pages ?? "1");
    let page = 0;

    table.columns = sample.columns;

    if ("filters" in sample) table.filters = sample.filters;
    table.rows = sample.page(page);
    table.more = page + 1 < pages;

    // With data-filter naming a gw-filter, the frame stands in for the app,
    // showing only the rows whose `data-column` value is ticked
    const filter = [...root.querySelectorAll("gw-filter")].find(
      (item) => item.id === table.dataset.filter,
    );

    filter?.addEventListener("change", () => {
      const column = filter.dataset.column ?? "";
      const all = sample.page(0);

      table.rows =
        filter.value.length === 0
          ? all
          : all.filter((row) => filter.value.includes(String(row[column])));
    });

    // With data-live naming a gw-switch, the table gets new rows while it's on,
    // as a server reporting would
    const live = [...root.querySelectorAll("gw-switch")].find(
      (item) => item.id === table.dataset.live,
    );

    let report = 0;
    let timer: ReturnType<typeof setInterval> | undefined;

    live?.addEventListener("change", () => {
      clearInterval(timer);

      if (!live.checked) return;

      timer = setInterval(() => {
        if (!table.isConnected) clearInterval(timer);
        else table.rows = serviceRows(++report);
      }, reportEvery);
    });

    // With data-pick, the frame stands in for the app, picking a pressed row
    if (table.dataset.pick !== undefined) {
      on(table, "row-press", (event) => {
        table.currentRow = event.detail.value;
      });
    }

    table.addEventListener("more", () => {
      setTimeout(() => {
        page += 1;
        table.rows = [...table.rows, ...sample.page(page)];
        table.more = page + 1 < pages;
        loaded(table, page + 1);
      }, loadTime);
    });
  }
};
