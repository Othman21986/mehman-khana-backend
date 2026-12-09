import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";

// POST /api/orders/[id]/assign — admin/pos only.
// Manual: { riderId }. Auto: { auto: true } — first online rider with no
// current delivery (fewest trips first). Manual is the fallback if auto
// finds nobody: the response says so and the order stays unassigned.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!requireRole(req, ["admin", "pos"])) return err("Admin/POS token required", 401);
  const body = await req.json().catch(() => ({}));
  const order = await prisma.order.findUnique({ where: { id: params.id } });
  if (!order) return err("Order not found", 404);
  if (["Delivered", "Cancelled"].includes(order.status)) {
    return err(`Cannot assign a ${order.status} order`, 409);
  }
  if (order.riderId) return err(`Order is already assigned to a rider`, 409);

  let rider = null;
  let mode: "manual" | "auto" = "manual";
  if (typeof body.riderId === "string" && body.riderId) {
    rider = await prisma.rider.findUnique({ where: { id: body.riderId } });
    if (!rider) return err("Rider not found", 404);
    if (!rider.isOnline) return err(`Rider ${rider.name} is offline`, 409);
    if (rider.currentOrderId) return err(`Rider ${rider.name} already has a delivery`, 409);
  } else if (body.auto === true) {
    mode = "auto";
    rider = await prisma.rider.findFirst({
      where: { isOnline: true, currentOrderId: null },
      orderBy: { totalTrips: "asc" },
    });
    if (!rider) {
      return ok({
        assigned: false,
        mode: "auto",
        message: "No online rider is free right now — assign manually when a rider is free.",
        order,
      });
    }
  } else {
    return err("Send { riderId } for manual assign or { auto: true } for auto-assign", 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id: order.id },
      data: { riderId: rider!.id },
      include: {
        items: true,
        history: { orderBy: { createdAt: "asc" } },
        payment: true,
        rider: { select: { id: true, name: true, phone: true, isOnline: true } },
      },
    });
    await tx.rider.update({ where: { id: rider!.id }, data: { currentOrderId: order.id } });
    await tx.orderStatusHistory.create({
      data: { orderId: order.id, status: order.status, changedBy: String(body.assignedBy ?? "staff"), note: `Assigned to ${rider!.name} (${mode})` },
    });
    return o;
  });
  return ok({ assigned: true, mode, order: updated });
}
