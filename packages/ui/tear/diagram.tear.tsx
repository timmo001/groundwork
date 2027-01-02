/**
 * A tear model test for `gw-diagram`'s lite drawing in Chromium: a static
 * diagram is one image with no tab stops; an interactive one is picked by
 * press and keys, left to right and right to left; new `nodes` keep the
 * focused node's elements and the scroll, and move focus on when it goes; a
 * `tree` of many nodes, with several starts, a cycle and a merge, overlaps
 * nothing; node states are drawn; and hit areas reach a finger's size.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test } from "@anomaly/tear/mbt";
import { browser, type Page } from "@anomaly/tear-browser";

const scenarios = [
  "static",
  "aria",
  "keys",
  "rtl",
  "live",
  "tree",
  "states",
  "targets",
] as const;

type Scenario = (typeof scenarios)[number];

/** What the page's helpers hold between a scenario's calls. */
interface Rig {
  readonly draw: (
    settings: Readonly<Record<string, string | boolean>>,
    nodes: readonly object[],
    edges: readonly object[],
  ) => Promise<void>;
  readonly node: (id: string) => SVGGElement | null;
  readonly focus: (id: string) => void;
  readonly focused: () => string;
  readonly picks: string[];
}

declare global {
  interface Window {
    rig: Rig;
  }
}

const chain = [
  { id: "a", label: "Start", detail: "Reads the source" },
  { id: "b", label: "Build", status: { tone: "success", label: "Passing" } },
  { id: "c", label: "Check", badge: "2 new" },
  { id: "d", label: "Skip", disabled: true },
  { id: "e", label: "Release" },
];

const links = [
  { from: "a", to: "b" },
  { from: "a", to: "c" },
  { from: "b", to: "d" },
  { from: "c", to: "e" },
];

const focused = (tab: Page) => tab.evaluate(() => window.rig.focused());

/** Each scenario's failures, empty when it passes. */
const run = async (tab: Page, scenario: Scenario) => {
  const failures: string[] = [];

  const expect = (passed: boolean, what: string) => {
    if (!passed) failures.push(what);
  };

  const press = async (key: string, wanted: string) => {
    await tab.keyboard.press(key);

    const now = await focused(tab);

    expect(now === wanted, `${key} went to ${now}, not ${wanted}`);
  };

  const draw = (
    settings: Readonly<Record<string, string | boolean>>,
    nodes: readonly object[] = chain,
    edges: readonly object[] = links,
  ) =>
    tab.evaluate(
      ({ settings, nodes, edges }) => window.rig.draw(settings, nodes, edges),
      {
        settings,
        nodes,
        edges,
      },
    );

  const report = async (check: () => string[]) => {
    failures.push(...(await tab.evaluate(check)));
  };

  // Tab from the button before the diagram
  const tabIn = async () => {
    await tab.evaluate(() => {
      document.querySelector("button")?.focus();
    });
    await tab.keyboard.press("Tab");

    return tab.evaluate(
      () =>
        document.querySelector("gw-diagram")?.shadowRoot?.activeElement
          ?.outerHTML ?? "",
    );
  };

  if (scenario === "static") {
    await draw({});
    expect((await tabIn()) === "", "Tab stops in a static diagram");
    await report(() => {
      const root = document.querySelector("gw-diagram")?.shadowRoot;
      const svg = root?.querySelector("svg");
      const wrong: string[] = [];

      if (svg?.getAttribute("role") !== "img") wrong.push("no role=img");

      if (root?.querySelector("[tabindex], [role=button]"))
        wrong.push("a static diagram has tab stops");

      if (
        root?.querySelector(".diagram")?.getAttribute("data-fit") !== "contain"
      )
        wrong.push("a static diagram doesn't fit");

      return wrong;
    });
  }

  if (scenario === "aria") {
    await draw({ interactive: true, selected: "c" });
    await report(() => {
      const root = document.querySelector("gw-diagram")?.shadowRoot;
      const wrong: string[] = [];
      const stops = root?.querySelectorAll('[tabindex="0"]') ?? [];
      const b = window.rig.node("b");

      if (root?.querySelector("svg")?.getAttribute("role") !== "group")
        wrong.push("no role=group");

      if (stops.length !== 1 || stops[0] !== window.rig.node("c"))
        wrong.push("the selected node isn't the one tab stop");

      if (b?.getAttribute("aria-label") !== "Build, Passing")
        wrong.push(`named ${b?.getAttribute("aria-label")}`);

      if (window.rig.node("c")?.getAttribute("aria-current") !== "true")
        wrong.push("no aria-current");

      if (window.rig.node("d")?.getAttribute("aria-disabled") !== "true")
        wrong.push("no aria-disabled");

      if (!root?.querySelector(".edge")?.closest('[aria-hidden="true"]'))
        wrong.push("edges aren't hidden");

      if (
        root?.querySelector(".diagram")?.getAttribute("data-fit") !== "scroll"
      )
        wrong.push("an interactive diagram doesn't scroll");

      return wrong;
    });
  }

  if (scenario === "keys") {
    await draw({ interactive: true });

    const first = await tabIn();

    expect(
      first.startsWith("<g") && (await focused(tab)) === "a",
      "Tab doesn't land on the first node",
    );
    await tab.keyboard.press("Enter");
    await tab.keyboard.press("Space");
    await press("ArrowRight", "b");
    await press("ArrowDown", "c");
    await press("ArrowRight", "e");
    await press("ArrowLeft", "c");
    await press("ArrowUp", "b");
    await press("ArrowRight", "d");
    await tab.keyboard.press("Enter");
    await press("Home", "a");
    await press("End", "e");
    await report(() => {
      const wrong: string[] = [];
      const diagram = document.querySelector("gw-diagram");

      window.rig
        .node("b")
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

      const picks = window.rig.picks.join();

      if (picks !== "a,a,b") wrong.push(`picked ${picks}`);

      if (diagram?.getAttribute("selected") !== "")
        wrong.push("a pick changed selected");

      return wrong;
    });
    await draw({ interactive: true, direction: "down" });
    await tab.evaluate(() => {
      window.rig.focus("a");
    });
    await press("ArrowDown", "b");
    await press("ArrowRight", "c");
    await press("ArrowUp", "a");
  }

  if (scenario === "rtl") {
    await draw({ interactive: true, dir: "rtl" });
    await tab.evaluate(() => {
      window.rig.focus("a");
    });
    await press("ArrowLeft", "b");
    await press("ArrowRight", "a");
    await report(() => {
      const x = (id: string) =>
        window.rig.node(id)?.getBoundingClientRect().x ?? 0;

      return x("a") > x("b") ? [] : ["right to left isn't mirrored"];
    });
  }

  if (scenario === "live") {
    await draw({ interactive: true, style: "display:block;width:200px" });
    await report(() => {
      window.rig.focus("c");

      return [];
    });
    await tab.evaluate(async () => {
      const diagram = document.querySelector("gw-diagram");
      const view = diagram?.shadowRoot?.querySelector(".diagram");
      const group = window.rig.node("c");
      const dot = window.rig.node("b")?.querySelector(".status-dot");

      if (!diagram || !view) return;

      view.scrollLeft = 40;
      diagram.nodes = diagram.nodes.map((node) => ({
        ...node,
        detail: "Running",
      }));
      await diagram.updateComplete;

      document.body.dataset.kept = String(
        window.rig.node("c") === group &&
          window.rig.node("b")?.querySelector(".status-dot") === dot &&
          window.rig.focused() === "c" &&
          view.scrollLeft === 40,
      );

      diagram.nodes = diagram.nodes.filter((node) => node.id !== "c");
      await diagram.updateComplete;
    });
    await report(() => {
      const wrong: string[] = [];

      if (document.body.dataset.kept !== "true")
        wrong.push("an update lost the node, focus or scroll");

      if (window.rig.focused() !== "a")
        wrong.push(`focus fell to ${window.rig.focused()}, not the parent`);

      return wrong;
    });
    await tab.evaluate(async () => {
      const diagram = document.querySelector("gw-diagram");
      const outside = document.querySelector("button");

      if (!diagram || !outside) return;

      outside.focus();
      diagram.nodes = diagram.nodes.filter((node) => node.id !== "a");
      await diagram.updateComplete;
      document.body.dataset.kept = String(document.activeElement === outside);
    });
    await report(() =>
      document.body.dataset.kept === "true"
        ? []
        : ["an update took focus from outside"],
    );
  }

  if (scenario === "tree") {
    const nodes = Array.from({ length: 24 }, (_, i) => ({
      id: `n${i}`,
      label: i % 5 === 0 ? `A much longer name for step ${i}` : `Step ${i}`,
      detail: i % 3 === 0 ? "with_a_very_long_unspaced_token_".repeat(3) : "",
    }));

    // Two trees, a merge into n7, a cycle nothing leads into, and an edge
    // back to a start
    const edges = [
      ...[1, 2, 3].map((i) => ({ from: "n0", to: `n${i}` })),
      ...[4, 5, 6, 7, 8, 9].map((i) => ({
        from: `n${Math.floor(i / 3)}`,
        to: `n${i}`,
      })),
      { from: "n1", to: "n7" },
      ...[11, 12, 13, 14, 15, 16, 17, 18, 19].map((i) => ({
        from: i < 14 ? "n10" : "n11",
        to: `n${i}`,
      })),
      { from: "n20", to: "n21" },
      { from: "n21", to: "n22" },
      { from: "n22", to: "n20" },
      { from: "n22", to: "n23" },
      { from: "n9", to: "n0" },
      { from: "n5", to: "n5" },
    ];

    for (const direction of ["right", "down"]) {
      await draw({ layout: "tree", direction }, nodes, edges);
      await report(() => {
        const root = document.querySelector("gw-diagram")?.shadowRoot;
        const wrong: string[] = [];
        const down = document.querySelector("gw-diagram")?.direction === "down";

        const boxes = [...(root?.querySelectorAll(".node-box") ?? [])].map(
          (box) => box.getBoundingClientRect(),
        );

        if (boxes.length !== 24) wrong.push(`${boxes.length} nodes drawn`);

        for (const [i, a] of boxes.entries()) {
          for (const b of boxes.slice(i + 1)) {
            if (
              a.left < b.right - 1 &&
              b.left < a.right - 1 &&
              a.top < b.bottom - 1 &&
              b.top < a.bottom - 1
            )
              wrong.push("two nodes overlap");
          }
        }

        const middle = (id: string) => {
          const box = window.rig
            .node(id)
            ?.querySelector(".node-box")
            ?.getBoundingClientRect();

          if (!box) return 0;

          return down ? box.x + box.width / 2 : box.y + box.height / 2;
        };

        if (Math.abs(middle("n0") - (middle("n1") + middle("n3")) / 2) > 1)
          wrong.push("a parent isn't centered on its children");

        // The merge, the cycle's closing edge and the edge back to a start
        const dashed = root?.querySelectorAll(".edge[data-dashed]").length;

        if (dashed !== 3) wrong.push(`${dashed} dashed edges`);

        return wrong;
      });
    }
  }

  if (scenario === "states") {
    await draw({ interactive: true, selected: "a" }, [
      {
        id: "a",
        label: "Gateway",
        tone: "info",
        detail: "one two three four five six seven eight nine ten ".repeat(3),
        status: { tone: "success", label: "Healthy", pulse: true },
        badge: "3 queued",
        muted: true,
      },
      { id: "b", label: "Plain" },
    ]);
    await report(() => {
      const wrong: string[] = [];
      const a = window.rig.node("a");
      const b = window.rig.node("b");
      const box = a?.querySelector(".node-box");

      if (a?.getAttribute("part") !== "node selected")
        wrong.push("no selected part");

      if (!box || getComputedStyle(box).strokeDasharray !== "none")
        wrong.push("a selected node's border is dashed");

      if (!a?.hasAttribute("data-muted")) wrong.push("not muted");

      if (!a?.querySelector(".status-dot[data-pulse][data-tone=success]"))
        wrong.push("no pulsing status dot");

      if (a?.querySelectorAll(".node-detail > tspan").length !== 2)
        wrong.push("the detail isn't two lines");

      if (!a?.querySelector("title")) wrong.push("no title for a cut detail");

      if (a?.querySelector(".node-badge")?.textContent !== "3 queued")
        wrong.push("no badge");

      if (b?.querySelector(".node-badge, .status-dot, .node-detail, title"))
        wrong.push("a plain node drew parts it has no data for");

      return wrong;
    });
  }

  if (scenario === "targets") {
    await draw({
      interactive: true,
      style:
        "--gw-target-min:44px;--gw-diagram-node-width:24px;--gw-font-size-s:8px",
    });
    await report(() => {
      const hits = [
        ...(document
          .querySelector("gw-diagram")
          ?.shadowRoot?.querySelectorAll(".node-hit") ?? []),
      ].map((hit) => hit.getBoundingClientRect());

      const wrong: string[] = [];

      if (hits.some((hit) => hit.width < 43.5 || hit.height < 43.5))
        wrong.push("a hit area is under 44px");

      for (const [i, a] of hits.entries()) {
        for (const b of hits.slice(i + 1)) {
          if (
            a.left < b.right - 0.5 &&
            b.left < a.right - 0.5 &&
            a.top < b.bottom - 0.5 &&
            b.top < a.bottom - 0.5
          )
            wrong.push("two hit areas overlap");
        }
      }

      return wrong;
    });
  }

  await tab.evaluate((result) => {
    document.body.dataset.result = result;
  }, JSON.stringify({ scenario, failures }));
};

const page = browser<void, Scenario, string>({
  viewport: { width: 1000, height: 800 },
  act: run,
  observe: (tab) =>
    tab.evaluate(() => document.body.dataset.result ?? '{"failures":[]}'),
});

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Scenario;
}

export default test<Step, { ran: number }, { ui: typeof page }>({
  id: "diagram",
  maxSteps: scenarios.length,
  hosts: { ui: page },
  state: () => ({ ran: 0 }),
  // In order, so every run covers each
  choices: (w) => [
    choice<Step>({ ui: scenarios[w.state.ran % scenarios.length] ?? "static" }),
  ],
  act(w, { ui }) {
    w.state.ran++;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const json: string | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (json === null) return;

    const result: { scenario?: string; failures: string[] } = JSON.parse(json);

    assert(
      result.failures.length === 0,
      "diagram",
      `${result.scenario}: ${result.failures.join("; ")}`,
    );
  },
});

/** Runs in the page: one diagram, drawn afresh for each scenario. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-diagram.js");

  const outside = document.createElement("button");

  outside.id = "outside";
  outside.textContent = "Outside";
  root.append(outside);

  const picks: string[] = [];

  const find = () => document.querySelector("gw-diagram");

  const node = (id: string) => {
    const group = find()?.shadowRoot?.querySelector(`[data-id="${id}"]`);

    return group instanceof SVGGElement ? group : null;
  };

  window.rig = {
    picks,
    node,
    focus: (id) => node(id)?.focus(),
    focused: () =>
      find()?.shadowRoot?.activeElement?.getAttribute("data-id") ??
      document.activeElement?.id ??
      "",
    draw: async (settings, nodes, edges) => {
      find()?.remove();
      picks.length = 0;

      const diagram = document.createElement("gw-diagram");

      for (const [name, value] of Object.entries(settings)) {
        if (value !== false)
          diagram.setAttribute(name, value === true ? "" : value);
      }

      diagram.setAttribute("nodes", JSON.stringify(nodes));
      diagram.setAttribute("edges", JSON.stringify(edges));
      diagram.addEventListener("pick", (event) => {
        if (event instanceof CustomEvent) picks.push(event.detail.id);
      });
      root.append(diagram);
      await diagram.updateComplete;
    },
  };
}
