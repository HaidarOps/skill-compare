import { NextResponse, type NextRequest } from "next/server";
import { isOwnerId, OWNER_COOKIE, OWNER_MAX_AGE } from "./lib/owner";

/** Gives each browser an anonymous ID on its first API call; skills and runs are saved under it. */
export function proxy(request: NextRequest) {
  if (isOwnerId(request.cookies.get(OWNER_COOKIE)?.value)) return NextResponse.next();

  const id = crypto.randomUUID();
  // Add it to this request too, so the route handler already sees it.
  const headers = new Headers(request.headers);
  headers.set("cookie", [request.headers.get("cookie"), `${OWNER_COOKIE}=${id}`].filter(Boolean).join("; "));
  const response = NextResponse.next({ request: { headers } });
  response.cookies.set({ name: OWNER_COOKIE, value: id, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: OWNER_MAX_AGE });
  return response;
}

export const config = { matcher: "/api/:path*" };
