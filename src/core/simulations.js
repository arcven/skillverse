export const products = {
  notebook: { name: "Notebooks", cost: 140, fair: 320, demand: 102 },
  tote: { name: "Canvas totes", cost: 220, fair: 460, demand: 83 },
  kit: { name: "Desk kits", cost: 360, fair: 740, demand: 61 }
};

/** @param {number} value */
export const money = value => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2
}).format(value);

/** @param {unknown} value */
export function numeric(value, min = 0, max = 1_000_000) {
  if ((typeof value !== "string" && typeof value !== "number") || String(value).trim() === "") return null;
  if (typeof value === "string" && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
}

/** @param {unknown} value */
export function integer(value, min = 0, max = 1_000_000) {
  const number = numeric(value, min, max);
  return Number.isInteger(number) ? number : null;
}

/** @param {Record<string, string | number>} input */
export function business(input, { capital = 50000, service = 0 } = {}) {
  const units = integer(input.units, 1, 500);
  const price = integer(input.price, 1, 3000);
  const ads = integer(input.ads, 0, 20000);
  const fixed = integer(input.fixed, 0, 20000);
  if (!Object.hasOwn(products, input.product) || units === null || price === null || ads === null || fixed === null) {
    return { error: "Choose a product and enter whole numbers within the listed ranges." };
  }
  const product = products[/** @type {keyof typeof products} */ (input.product)];
  const purchases = units * product.cost;
  const expenses = ads + fixed;
  if (purchases + expenses > capital) return { error: "Purchases and expenses exceed your starting cash." };
  const demand = Math.max(0, Math.floor(product.demand + ads / 240 - (price - product.fair) / 6));
  const sold = Math.min(units, demand);
  const unsold = units - sold;
  const revenue = sold * price;
  const cogs = sold * product.cost;
  const profit = revenue - cogs - expenses;
  const closingCash = capital - purchases - expenses + revenue;
  const fill = demand ? sold / demand : 0;
  const satisfaction = Math.round(Math.min(100, Math.max(0,
    55 + 35 * fill - Math.max(0, price - product.fair) / 12 + service)));
  return { demand, sold, unsold, revenue, cogs, profit, purchases, expenses, closingCash,
    inventoryValue: unsold * product.cost, cashFlow: closingCash - capital, satisfaction };
}

export const channels = [
  { id: "search", name: "Local search", cost: 600, visits: 120, conversion: 0.12 },
  { id: "social", name: "Social video", cost: 450, visits: 200, conversion: 0.045 },
  { id: "email", name: "Newsletter", cost: 300, visits: 60, conversion: 0.19 }
];

/** @param {Record<string, string | number>} input */
export function marketing(input) {
  const placements = channels.map(channel => integer(input[channel.id], 0, 20));
  if (placements.includes(null)) return { error: "Enter a whole number from 0 to 20 for every channel." };
  const rows = channels.map((channel, index) => {
    const count = placements[index] ?? 0;
    const visits = count * channel.visits;
    return { name: channel.name, spend: channel.cost * count, visits, customers: Math.floor(visits * channel.conversion) };
  });
  const spend = rows.reduce((sum, row) => sum + row.spend, 0);
  const customers = rows.reduce((sum, row) => sum + row.customers, 0);
  if (spend > 3600) return { error: "Your placements cost more than the ₹3,600 campaign budget." };
  const contribution = customers * 95;
  return { rows, spend, customers, contribution, net: contribution - spend,
    cac: customers ? spend / customers : null, returnRate: spend ? (contribution - spend) / spend : null };
}

/** @param {Record<string, string | number>} input */
export function inventory(input) {
  const first = integer(input.first, 0, 160);
  const reorder = integer(input.reorder, 0, 160);
  const demand1 = 52, demand2 = 76, cash = 20000, cost = 125, price = 190;
  if (first === null || reorder === null) return { error: "Enter whole numbers from 0 to 160." };
  let closingCash = cash - first * cost;
  const sold1 = Math.min(first, demand1);
  const afterWeek1 = first - sold1;
  closingCash += sold1 * price;
  if (reorder * cost > closingCash) return { error: "Week 1 cash cannot cover that reorder." };
  const sold2 = Math.min(afterWeek1 + reorder, demand2);
  closingCash += sold2 * price - reorder * cost;
  return { sold1, sold2, missed: demand1 + demand2 - sold1 - sold2,
    leftover: afterWeek1 + reorder - sold2, closingCash };
}
