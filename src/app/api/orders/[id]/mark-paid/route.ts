import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";

// POST /api/orders/[id]/mark-paid — admin/pos/rider.
// Test mode: staff confirms the online payment manually. When real gateways
// go live, the gateway webhook will call this instead.
// Rider role is allowed so the rider app can confirm cash-on-delivery with
// the shared RIDER_TOKEN; the app only calls it for its own assigned orders
// (the token carries no per-rider identity, so the backend cannot check
// which rider is calling).
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!requireRole(req, ["admin", "pos", "rider"])) return err("Admin/POS/Rider token required", 401);
  const body = await req.json().catch(() => ({}));
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { payment: true },
  });
  if (!order) return err("Order not found", 404);
  if (order.paymentStatus === "paid") return err("Order is already marked paid", 409);
  if (order.status === "Cancelled") return err("Cannot mark a cancelled order paid", 409);
  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id: order.id },
      data: { paymentStatus: "paid" },
      include: {
        items: true,
        history: { orderBy: { createdAt: "asc" } },
        payment: true,
        rider: { select: { id: true, name: true, phone: true, isOnline: true } },
      },
    });
    if (order.payment) {
      await tx.payment.update({
        where: { id: order.payment.id },
        data: {
          status: "paid",
          reference: body.reference ? String(body.reference) : order.payment.reference,
          markedPaidBy: body.markedBy ? String(body.markedBy) : "staff",
          markedPaidAt: new Date(),
        },
      });
    }
    await tx.orderStatusHistory.create({
      data: { orderId: order.id, status: order.status, changedBy: String(body.markedBy ?? "staff"), note: "Payment marked paid (test mode)" },
    });
    return o;
  });
  return ok(updated);
}
