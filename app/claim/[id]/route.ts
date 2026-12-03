import { NextResponse } from "next/server";
import { isOwnerId, OWNER_COOKIE, OWNER_MAX_AGE } from "@/lib/owner";

/**
 * Puts a visitor ID into this browser, e.g. to open your own history on a new device.
 * The link works like a password: anyone who has it sees that history.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = NextResponse.redirect(new URL("/", req.url));
  if (isOwnerId(id)) res.cookies.set({ name: OWNER_COOKIE, value: id, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: OWNER_MAX_AGE });
  return res;
}
