import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";

// GET /api/menu — public. ?all=true (staff token) also lists unavailable items.
export async function GET(req: NextRequest) {
  const all = req.nextUrl.searchParams.get("all") === "true";
  if (all && !getRole(req)) return err("Staff token required for ?all=true", 401);
  const items = await prisma.menuItem.findMany({
    where: all ? {} : { isAvailable: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  return ok({ count: items.length, items });
}
