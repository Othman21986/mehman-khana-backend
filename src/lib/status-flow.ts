import { OrderStatus } from "@prisma/client";

// Unified status flow — every app uses these exact names.
// Placed → Accepted → Preparing → Ready → PickedUp → OnTheWay → Delivered
// Cancelled only from Placed / Accepted, and cancelling restocks items.
export const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  Placed: ["Accepted", "Cancelled"],
  Accepted: ["Preparing", "Cancelled"],
  Preparing: ["Ready"],
  Ready: ["PickedUp"],
  PickedUp: ["OnTheWay"],
  OnTheWay: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return STATUS_FLOW[from].includes(to);
}

export const ALL_STATUSES: OrderStatus[] = [
  "Placed",
  "Accepted",
  "Preparing",
  "Ready",
  "PickedUp",
  "OnTheWay",
  "Delivered",
  "Cancelled",
];
