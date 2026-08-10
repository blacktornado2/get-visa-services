import { cookies } from "next/headers";

// src/proxy.ts only gates page routes (/admin/:path*). Server Actions are
// independently reachable via direct POST regardless of which page invoked
// them, so every mutation must re-check auth itself — the route-level gate
// does not extend to them. See Next's own docs on this exact pitfall:
// node_modules/next/dist/docs/01-app/02-guides/data-security.md.
export async function assertAdmin(): Promise<void> {
  const password = process.env.ADMIN_PASSWORD;
  const cookie = (await cookies()).get("gvs_admin")?.value;
  if (!password || cookie !== password) {
    throw new Error("Unauthorised");
  }
}
