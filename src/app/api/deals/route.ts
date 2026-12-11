import { ok } from "@/lib/http";
import { DEALS } from "@/lib/deals";

// GET /api/deals — public. Fixed bundle deals with server-side prices.
// Order a deal via POST /api/orders with an item line { dealId, quantity }.
export async function GET() {
  return ok({ count: DEALS.length, deals: DEALS });
}
