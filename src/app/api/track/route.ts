import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, err } from "@/lib/http";

// GET /api/track?code=MK-123456&phone=03xxxxxxxxx — customer live tracking.
// Phone must match the order, so a code alone is not enough to see details.
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const code = sp.get("code") ?? "";
  const phone = sp.get("phone") ?? "";
  if (!code || !phone) return err("code and phone are required", 400);
  const order = await prisma.order.findUnique({
    where: { code },
    include: {
      items: true,
      history: { orderBy: { createdAt: "asc" } },
      rider: { select: { name: true, phone: true } },
    },
  });
  if (!order || order.customerPhone !== phone) return err("Order not found", 404);
  return ok({
    code: order.code,
    status: order.status,
    paymentStatus: order.paymentStatus,
    grandTotal: order.grandTotal,
    items: order.items,
    rider: order.rider,
    history: order.history,
    createdAt: order.createdAt,
  });
}
