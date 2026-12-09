import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";

// GET /api/riders — staff only. ?online=true filters to online riders.
export async function GET(req: NextRequest) {
  if (!requireRole(req, ["admin", "pos", "rider"])) return err("Staff token required", 401);
  const online = req.nextUrl.searchParams.get("online");
  const riders = await prisma.rider.findMany({
    where: online === "true" ? { isOnline: true } : {},
    orderBy: { name: "asc" },
  });
  return ok({ count: riders.length, riders });
}

// POST /api/riders — admin only. Body: { name, phone }
export async function POST(req: NextRequest) {
  if (!requireRole(req, ["admin"])) return err("Admin token required", 401);
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const phone = String(body?.phone ?? "").trim();
  if (!name || !phone) return err("name and phone are required", 400);
  try {
    const rider = await prisma.rider.create({ data: { name, phone } });
    return ok(rider, 201);
  } catch {
    return err("A rider with this phone already exists", 409);
  }
}
