import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";

type Ctx = { params: { id: string } };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const item = await prisma.menuItem.findUnique({ where: { id: params.id } });
  if (!item) return err("Menu item not found", 404);
  return ok(item);
}

// PATCH /api/menu/[id] — admin only. Body: { stock?, isAvailable?, sizes?, price? }
// "price" only works for single-size items; for pizzas send full "sizes" array.
export async function PATCH(req: NextRequest, { params }: Ctx) {
  if (!requireRole(req, ["admin"])) return err("Admin token required", 401);
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (typeof body.stock === "number" || body.stock === null) data.stock = body.stock;
  if (typeof body.isAvailable === "boolean") data.isAvailable = body.isAvailable;
  if (Array.isArray(body.sizes)) {
    const valid = body.sizes.every(
      (s: unknown) =>
        typeof s === "object" && s !== null &&
        typeof (s as { size?: unknown }).size === "string" &&
        typeof (s as { price?: unknown }).price === "number" &&
        (s as { price: number }).price > 0
    );
    if (!valid) return err("sizes must be [{ size, price }] with price > 0", 400);
    data.sizes = body.sizes;
  }
  if (typeof body.price === "number") {
    const item = await prisma.menuItem.findUnique({ where: { id: params.id } });
    if (!item) return err("Menu item not found", 404);
    const sizes = item.sizes as { size: string; price: number }[];
    if (sizes.length !== 1) return err("Use sizes array for multi-size items (pizzas)", 400);
    if (body.price <= 0) return err("price must be > 0", 400);
    data.sizes = [{ size: sizes[0].size, price: body.price }];
  }
  try {
    const updated = await prisma.menuItem.update({ where: { id: params.id }, data });
    return ok(updated);
  } catch {
    return err("Menu item not found", 404);
  }
}
