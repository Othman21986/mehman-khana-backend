// Bundle deals — fixed discount prices, defined server-side.
// A deal is ordered as one line { dealId, quantity } and priced here,
// never from the client. Components are for display/reference only;
// the deal price below is the single source of truth.
// Prices in PKR. Item sums: 2290 / 920 / 1560 (shown struck through in apps).

export interface DealComponent {
  name: string; // menu item name, for display
  quantity: number;
  size?: string; // e.g. "XL" for pizzas
}

export interface Deal {
  id: string;
  name: string;
  price: number; // fixed bundle price in PKR
  components: DealComponent[];
}

export const DEALS: Deal[] = [
  {
    id: "crown-crust-family-deal",
    name: "Crown Crust Family Deal",
    price: 1990,
    components: [
      { name: "Crown Crust", quantity: 1, size: "XL" },
      { name: "1.5 Ltr Drink", quantity: 1 },
    ],
  },
  {
    id: "zinger-duo-deal",
    name: "Zinger Duo Deal",
    price: 790,
    components: [
      { name: "Zinger Burger", quantity: 2 },
      { name: "French Fries", quantity: 1 },
    ],
  },
  {
    id: "smash-feast",
    name: "Smash Feast",
    price: 1390,
    components: [
      { name: "Umami Smash Burger", quantity: 1 },
      { name: "Swiss Mushroom Smash Burger", quantity: 1 },
      { name: "Mayo Fries", quantity: 1 },
    ],
  },
];

const dealsById = new Map(DEALS.map((d) => [d.id, d]));

/** Look up a deal by its id; undefined if unknown. */
export function getDeal(dealId: string): Deal | undefined {
  return dealsById.get(dealId);
}
