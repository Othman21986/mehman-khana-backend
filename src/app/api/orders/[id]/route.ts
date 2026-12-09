import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, err } from "@/lib/http";

const ORDER_INCLUDE = {
  items: true,
  history: { orderBy: { createdAt: "asc" } },
  payment: true,
  rider: { select: { id: true, name: true, phone: true, isOnline: true } },
} as const;

// GET /api/orders/[id] — id may be the DB id or the MK- code.
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const id = params.id;
  const order = params.id.startsWith("MK-")
    ? await prisma.order.findUnique({ where: { code: id }, include: ORDER_INCLUDE })
    : await prisma.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
  if (!order) return err("Order not found", 404);
  return ok(order);
}
