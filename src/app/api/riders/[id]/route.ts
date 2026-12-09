import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ok, err } from "@/lib/http";

// PATCH /api/riders/[id] — admin/pos/rider. Body: { isOnline? }
// (Riders toggle their own Online/Offline from the rider app.)
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (!requireRole(req, ["admin", "pos", "rider"])) return err("Staff token required", 401);
  const body = await req.json().catch(() => ({}));
  if (typeof body.isOnline !== "boolean") return err("isOnline (true/false) is required", 400);
  try {
    const rider = await prisma.rider.update({
      where: { id: params.id },
      data: { isOnline: body.isOnline },
    });
    return ok(rider);
  } catch {
    return err("Rider not found", 404);
  }
}
