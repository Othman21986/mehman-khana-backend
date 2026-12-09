// Order pricing rules — single source of truth for all 5 apps.
// Delivery fee: Rs. 50 (delivery only). Minimum order: Rs. 550 (items total).

export const DELIVERY_FEE = 50;
export const MIN_ORDER = 550;

export type OrderTypeInput = "delivery" | "pickup";

export interface PricedLineInput {
  unitPrice: number;
  quantity: number;
  extraTopping?: boolean;
  toppingPrice?: number;
}

/** One line: (unit price + topping if chosen) x quantity. */
export function lineTotal(line: PricedLineInput): number {
  const topping = line.extraTopping ? line.toppingPrice ?? 0 : 0;
  return (line.unitPrice + topping) * line.quantity;
}

export interface Totals {
  itemsTotal: number;
  deliveryFee: number;
  grandTotal: number;
}

export function computeTotals(lines: PricedLineInput[], type: OrderTypeInput): Totals {
  const itemsTotal = lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const deliveryFee = type === "delivery" ? DELIVERY_FEE : 0;
  return { itemsTotal, deliveryFee, grandTotal: itemsTotal + deliveryFee };
}

/** Minimum order applies to the items total (before delivery fee). */
export function meetsMinimumOrder(itemsTotal: number): boolean {
  return itemsTotal >= MIN_ORDER;
}
