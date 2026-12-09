import { ok } from "@/lib/http";

export async function GET() {
  return ok({ service: "mehman-khana-backend", status: "ok", time: new Date().toISOString() });
}
