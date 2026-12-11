import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";
import { computeTotals, meetsMinimumOrder, MIN_ORDER, DELIVERY_FEE } from "@/lib/pricing";
import { getDeal } from "@/lib/deals";
import { generateOrderCode } from "@/lib/order-code";

const ORDER_INCLUDE = {
  items: true,
  history: { orderBy: { createdAt: "asc" } },
  payment: true,
  rider: { select: { id: true, name: true, phone: true, isOnline: true } },
} satisfies Prisma.OrderInclude;

// GET /api/orders?status=&branch=&riderId=&phone=&limit=
// Staff token: any filter. No token: ?phone= is required (customer's own orders).
export async function GET(req: NextRequest) {
  const role = getRole(req);
  const sp = req.nextUrl.searchParams;
  const where: Prisma.OrderWhereInput = {};
  const status = sp.get("status");
  if (status) where.status = status as never;
  const branch = sp.get("branch");
  if (branch) where.branch = branch;
  const riderId = sp.get("riderId");
  if (riderId) where.riderId = riderId;
  const phone = sp.get("phone");
  if (phone) where.customerPhone = phone;
  if (!role && !phone) {
    return err("Customers must pass ?phone= ; staff must send a Bearer token", 401);
  }
  const limit = Math.min(Math.max(parseInt(sp.get("limit") ?? "50", 10) || 50, 1), 200);
  const orders = await prisma.order.findMany({
    where,
    include: ORDER_INCLUDE,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return ok({ count: orders.length, orders });
}

interface CreateItemInput {
  menuItemId?: string;
  dealId?: string;
  size?: string;
  quantity: number;
  extraTopping?: boolean;
}

// POST /api/orders — public (customer). Prices are always read server-side:
// menu prices from the DB, deal prices from src/lib/deals.ts.
// Body: { customerName, customerPhone, customerAddress?, type?, paymentMethod?,
//         notes?, items: [{ menuItemId, size?, quantity, extraTopping? }
//                         | { dealId, quantity }] }
// Rules: items total must be >= Rs. 550; delivery adds Rs. 50 fee; pickup adds 0.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return err("Invalid JSON body", 400);

  const customerName = String(body.customerName ?? "").trim();
  const customerPhone = String(body.customerPhone ?? "").trim();
  const type = body.type === "pickup" ? "pickup" : "delivery";
  const paymentMethod = ["cash", "jazzcash", "easypaisa", "card"].includes(body.paymentMethod)
    ? body.paymentMethod
    : "cash";
  const itemsInput = body.items as CreateItemInput[] | undefined;

  if (!customerName) return err("customerName is required", 400);
  if (!customerPhone) return err("customerPhone is required", 400);
  if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
    return err("items must be a non-empty array", 400);
  }

  // Load menu items from DB (single source of truth for menu prices).
  // Deal lines need no DB lookup — their fixed price lives in deals.ts.
  const ids = [...new Set(itemsInput.map((i) => i.menuItemId).filter((id): id is string => !!id))];
  const menuItems = await prisma.menuItem.findMany({ where: { id: { in: ids } } });
  const byId = new Map(menuItems.map((m) => [m.id, m]));

  const pricedLines: { menuItemId: string | null; name: string; size: string; unitPrice: number; quantity: number; extraTopping: boolean; toppingPrice: number; lineTotal: number }[] = [];
  for (const line of itemsInput) {
    if (line.dealId) {
      const deal = getDeal(line.dealId);
      if (!deal) return err(`Deal not found: ${line.dealId}`, 400);
      const qty = Math.floor(Number(line.quantity));
      if (!Number.isFinite(qty) || qty < 1) return err(`Invalid quantity for ${deal.name}`, 400);
      pricedLines.push({
        menuItemId: null,
        name: deal.name,
        size: "Regular",
        unitPrice: deal.price,
        quantity: qty,
        extraTopping: false,
        toppingPrice: 0,
        lineTotal: deal.price * qty,
      });
      continue;
    }
    if (!line.menuItemId) return err("Each item needs a menuItemId or a dealId", 400);
    const menu = byId.get(line.menuItemId);
    if (!menu) return err(`Menu item not found: ${line.menuItemId}`, 400);
    if (!menu.isAvailable) return err(`Item unavailable: ${menu.name}`, 400);
    const qty = Math.floor(Number(line.quantity));
    if (!Number.isFinite(qty) || qty < 1) return err(`Invalid quantity for ${menu.name}`, 400);
    const sizes = menu.sizes as { size: string; price: number }[];
    const sizeName = line.size ?? (sizes.length === 1 ? sizes[0].size : undefined);
    const sizeRow = sizes.find((s) => s.size === sizeName);
    if (!sizeRow) {
      return err(`Size "${line.size ?? ""}" is not available for ${menu.name}. Available: ${sizes.map((s) => s.size).join(", ")}`, 400);
    }
    if (menu.stock !== null && menu.stock < qty) {
      return err(`Out of stock: ${menu.name} (only ${menu.stock} left)`, 409);
    }
    const topping = line.extraTopping === true;
    const toppingMap = (menu.extraTopping ?? {}) as Record<string, number>;
    const toppingPrice = topping ? toppingMap[sizeRow.size] ?? 0 : 0;
    pricedLines.push({
      menuItemId: menu.id,
      name: menu.name,
      size: sizeRow.size,
      unitPrice: sizeRow.price,
      quantity: qty,
      extraTopping: topping,
      toppingPrice,
      lineTotal: (sizeRow.price + toppingPrice) * qty,
    });
  }

  const totals = computeTotals(
    pricedLines.map((l) => ({ unitPrice: l.unitPrice, quantity: l.quantity, extraTopping: l.extraTopping, toppingPrice: l.toppingPrice })),
    type
  );
  if (!meetsMinimumOrder(totals.itemsTotal)) {
    return err(
      `Minimum order is Rs. ${MIN_ORDER}. Your items total is Rs. ${totals.itemsTotal} — add Rs. ${MIN_ORDER - totals.itemsTotal} more.`,
      422
    );
  }

  // Create order + items + payment (pending, test mode) + history, decrement stock.
  let created: Awaited<ReturnType<typeof createOrder>> | null = null;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    try {
      created = await createOrder();
    } catch (e) {
      lastError = e;
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue; // code collision, retry
      throw e;
    }
  }
  if (!created) {
    console.error("Order create failed after retries:", lastError);
    return err("Could not create order, please try again", 500);
  }
  return ok(created, 201);

  async function createOrder() {
    const code = generateOrderCode();
    return prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          code,
          branch: String(body.branch ?? "Gulbahar"),
          type,
          customerName,
          customerPhone,
          customerAddress: body.customerAddress ? String(body.customerAddress) : null,
          itemsTotal: totals.itemsTotal,
          deliveryFee: totals.deliveryFee,
          grandTotal: totals.grandTotal,
          paymentMethod,
          paymentStatus: "pending",
          status: "Placed",
          notes: body.notes ? String(body.notes) : null,
          items: {
            create: pricedLines.map((l) => ({
              menuItemId: l.menuItemId,
              name: l.name,
              size: l.size,
              unitPrice: l.unitPrice,
              quantity: l.quantity,
              extraTopping: l.extraTopping,
              lineTotal: l.lineTotal,
            })),
          },
          payment: {
            create: { method: paymentMethod, status: "pending", amount: totals.grandTotal, mode: "test" },
          },
          history: { create: { status: "Placed", changedBy: "customer" } },
        },
        include: ORDER_INCLUDE,
      });
      // Decrement stock for tracked menu items only (stock null = untracked;
      // deal lines have no menuItemId and never touch stock).
      for (const l of pricedLines) {
        if (!l.menuItemId) continue;
        const menu = byId.get(l.menuItemId)!;
        if (menu.stock !== null) {
          await tx.menuItem.update({
            where: { id: menu.id },
            data: { stock: { decrement: l.quantity } },
          });
        }
      }
      return order;
    });
  }
}
