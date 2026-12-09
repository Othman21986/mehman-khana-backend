import type { NextRequest } from "next/server";

// Simple role tokens (see DEPLOY.md). Staff apps send:
//   Authorization: Bearer <ADMIN_TOKEN | POS_TOKEN | RIDER_TOKEN>
// Customer-facing endpoints (create order, view menu, track own order) are
// public by design; per-customer auth is a Phase B hardening item.

export type Role = "admin" | "pos" | "rider";

const TOKENS: Record<Role, string | undefined> = {
  admin: process.env.ADMIN_TOKEN,
  pos: process.env.POS_TOKEN,
  rider: process.env.RIDER_TOKEN,
};

export function getRole(req: NextRequest): Role | null {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  for (const role of Object.keys(TOKENS) as Role[]) {
    const expected = TOKENS[role];
    if (expected && token === expected) return role;
  }
  return null;
}

export function requireRole(req: NextRequest, allowed: Role[]): Role | null {
  const role = getRole(req);
  if (!role || !allowed.includes(role)) return null;
  return role;
}
