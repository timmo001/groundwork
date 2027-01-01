/** Made-up data and wiring for the recorded page. Nothing here is real. */
import "@fontsource-variable/mona-sans";
import "@fontsource-variable/geist-mono";
import "@timmo001/groundwork-ui/define/all";

interface Line {
  item: string;
  quantity: number;
  price: number;
}

const line = (item: string, quantity: number, price: number): Line => ({
  item,
  quantity,
  price,
});

const order = (
  id: string,
  name: string,
  ready: string,
  status: "Baking" | "Packed" | "Waiting",
  note: string,
  lines: Line[],
) => ({ id, name, ready, status, note, lines });

const orders = [
  order("harbor", "Harbor Cafe", "07:30", "Baking", "Collected from the side door. Slice the sourdough.", [line("Sourdough loaf", 6, 4.5), line("Butter croissant", 24, 2.2), line("Cinnamon bun", 12, 2.8)]),
  order("juniper", "Juniper Books", "08:15", "Packed", "For the reading group. One box without nuts.", [line("Almond croissant", 8, 2.9), line("Oat cookie", 20, 1.4), line("Lemon tart", 10, 3.6)]),
  order("meadow", "Meadow School", "09:00", "Baking", "Breakfast club. Leave at the front desk.", [line("Fruit scone", 40, 1.8), line("Seeded roll", 60, 0.9), line("Banana loaf", 4, 7.5)]),
  order("north", "North Yard Studio", "09:30", "Waiting", "Call on arrival, the bell is broken.", [line("Focaccia", 3, 6.0), line("Olive roll", 18, 1.2), line("Brownie", 16, 2.4)]),
  order("petal", "Petal and Stem", "10:00", "Waiting", "Opening day. Wrap each loaf on its own.", [line("Rye loaf", 5, 4.8), line("Cardamom bun", 14, 2.9), line("Shortbread", 24, 1.1)]),
  order("quarry", "Quarry Lane Gym", "10:45", "Waiting", "High protein shelf, restock Friday too.", [line("Seeded loaf", 8, 5.2), line("Flapjack", 30, 1.6), line("Bagel", 24, 1.3)]),
  order("river", "River Clinic", "11:15", "Waiting", "Staff lunch for the second floor.", [line("Baguette", 12, 2.1), line("Cheese straw", 20, 1.5), line("Apple turnover", 15, 2.7)]),
  order("slate", "Slate Hall", "12:00", "Waiting", "Evening talk. Deliver to the kitchen.", [line("Sausage roll", 36, 2.3), line("Mini quiche", 36, 1.9), line("Ginger cake", 3, 12)]),
  order("tide", "Tide Pool Nursery", "13:30", "Waiting", "No sesame in anything, please.", [line("Soft roll", 30, 0.8), line("Carrot muffin", 24, 1.7), line("Raisin bread", 4, 5.5)]),
  order("willow", "Willow Street Club", "15:00", "Waiting", "Birthday. Candles are in the drawer.", [line("Victoria sponge", 2, 18), line("Jam tart", 24, 1.2), line("Palmier", 18, 1.4)]),
];

const money = (value: number) => `£${value.toFixed(2)}`;

const pieces = (lines: Line[]) =>
  lines.reduce((sum, each) => sum + each.quantity, 0);

const tones = { Baking: "warning", Packed: "success", Waiting: "neutral" };

const layout = document.querySelector("gw-split-layout")!;
const list = document.querySelector("gw-nav-list")!;
const table = document.querySelector("gw-table")!;

const set = (id: string, text: string) => {
  document.getElementById(id)!.textContent = text;
};

const show = (id: string) => {
  const found = orders.find((each) => each.id === id)!;

  list.current = found.id;
  set("name", found.name);
  set("note", found.note);
  set("status", found.status);
  document.getElementById("status")!.setAttribute("tone", tones[found.status]);
  set("count", String(pieces(found.lines)));
  set(
    "total",
    money(
      found.lines.reduce((sum, each) => sum + each.quantity * each.price, 0),
    ),
  );
  set("ready", found.ready);
  table.rows = found.lines.map((each) => ({
    item: each.item,
    quantity: each.quantity,
    price: money(each.price),
  }));
};

table.columns = [
  { id: "item", header: "Item" },
  { id: "quantity", header: "Qty", numeric: true },
  { id: "price", header: "Each", numeric: true },
];
list.items = orders.map((each) => ({
  label: each.name,
  value: each.id,
  detail: `${pieces(each.lines)} items, ready ${each.ready}`,
}));
list.addEventListener("pick", (event) => {
  show((event as CustomEvent<{ value: string }>).detail.value);
  layout.page = "detail";
});
document
  .querySelector("[data-back]")!
  .addEventListener("click", () => layout.back());

// Side by side at any height on a wide screen; two pages on a phone.
if (innerWidth >= 600) layout.setAttribute("below", "0");

show("harbor");
