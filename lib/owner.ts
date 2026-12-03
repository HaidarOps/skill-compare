import { cookies } from "next/headers";

/** Cookie holding the visitor's anonymous ID. Set by proxy.ts on the first API call. */
export const OWNER_COOKIE = "sc_owner";
export const OWNER_MAX_AGE = 60 * 60 * 24 * 365 * 2;

export const isOwnerId = (id: string | undefined): id is string => !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** The visitor's anonymous ID, from the cookie. */
export async function ownerId() {
  const id = (await cookies()).get(OWNER_COOKIE)?.value;
  if (!isOwnerId(id)) throw new Error("Missing visitor ID cookie.");
  return id;
}
