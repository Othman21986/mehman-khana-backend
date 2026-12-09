import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";
import { canTransition, ALL_STATUSES } from "@/lib/status-flow";
import { OrderStatus } from "@prisma/client";

// PATCH /api/orders/[id]/status — staff only (admin/pos/rider).
// Body: { status, changedBy?, note? }
// Cancel must go through POST /api/orders/[id]/cancel (it restocks items).
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (!requireRole(req, ["admin", "pos", "rider"])) return err("Staff token required", 401);
  const body = await req.json().catch(() => null);
  const next = body?.status as OrderStatus | undefined;
  if (!next || !ALL_STATUSES.includes(next)) {
    return err(`status must be one of: ${ALL_STATUSES.join(", ")}`, 400);
  }
  if (next === "Cancelled") {
    return err("Use POST /api/orders/[id]/cancel to cancel (it restocks items)", 400);
  }
  const order = await prisma.order.findUnique({ where: { id: params.id } });
  if (!order) return err("Order not found", 404);
  if (!canTransition(order.status, next)) {
    return err(`Cannot move order from ${order.status} to ${next}`, 409);
  }
  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id: order.id },
      data: { status: next },
      include: {
        items: true,
        history: { orderBy: { createdAt: "asc" } },
        payment: true,
        rider: { select: { id: true, name: true, phone: true, isOnline: true } },
      },
    });
    await tx.orderStatusHistory.create({
      data: { orderId: order.id, status: next, changedBy: String(body.changedBy ?? "staff"), note: body.note ? String(body.note) : null },
    });
    // Delivered: free the rider and count the trip.
    if (next === "Delivered" && order.riderId) {
      await tx.rider.update({
        where: { id: order.riderId },
        data: { currentOrderId: null, totalTrips: { increment: 1 } },
      });
    }
    return o;
  });
  return ok(updated);
}
