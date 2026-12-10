import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// CORS: the customer website, the standalone HTML page and other browser
// clients call this API directly from the browser, from origins outside
// this deployment (Muse artifacts, Netlify/Vercel static hosting).
// Customer endpoints are public by design and staff endpoints are
// protected by Bearer tokens, not cookies, so allowing any origin is
// safe here — the tokens are the real protection.
export function middleware(req: NextRequest) {
  const res =
    req.method === "OPTIONS"
      ? new NextResponse(null, { status: 204 })
      : NextResponse.next();
  res.headers.set("Access-Control-Allow-Origin", "*");
  res.headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
  res.headers.set(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type"
  );
  return res;
}

export const config = {
  matcher: "/api/:path*",
};
