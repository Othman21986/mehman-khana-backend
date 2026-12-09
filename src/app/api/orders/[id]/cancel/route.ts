import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";

// POST /api/orders/[id]/cancel — cancels and RESTOCKS tracked items.
// Staff (admin/pos): allowed from Placed or Accepted.
// Customer (no token): must send matching phone, only from Placed.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const role = getRole(req);
  const body = await req.json().catch(() => ({}));
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { items: true },
  });
  if (!order) return err("Order not found", 404);

  const isStaff = role === "admin" || role === "pos";
  const isCustomer =
    !role && typeof body.phone === "string" && body.phone.trim() === order.customerPhone;

  if (isStaff) {
    if (!["Placed", "Accepted"].includes(order.status)) {
      return err(`Staff can only cancel orders in Placed or Accepted (now: ${order.status})`, 409);
    }
  } else if (isCustomer) {
    if (order.status !== "Placed") {
      return err(`Customers can only cancel while the order is Placed (now: ${order.status})`, 409);
    }
  } else {
    return err("Staff token, or matching customer phone, is required to cancel", 401);
  }

  const updated = await prisma.$transaction(async (tx) => {
    // Restock tracked items.
    for (const item of order.items) {
      if (!item.menuItemId) continue;
      const menu = await tx.menuItem.findUnique({ where: { id: item.menuItemId } });
      if (menu && menu.stock !== null) {
        await tx.menuItem.update({
          where: { id: menu.id },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
    const o = await tx.order.update({
      where: { id: order.id },
      data: {
        status: "Cancelled",
        cancelReason: body.reason ? String(body.reason) : null,
        cancelledAt: new Date(),
      },
      include: {
        items: true,
        history: { orderBy: { createdAt: "asc" } },
        payment: true,
        rider: { select: { id: true, name: true, phone: true, isOnline: true } },
      },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: "Cancelled",
        changedBy: isStaff ? String(body.cancelledBy ?? "staff") : "customer",
        note: body.reason ? String(body.reason) : null,
      },
    });
    if (order.riderId) {
      await tx.rider.update({ where: { id: order.riderId }, data: { currentOrderId: null } });
    }
    return o;
  });
  return ok(updated);
}
