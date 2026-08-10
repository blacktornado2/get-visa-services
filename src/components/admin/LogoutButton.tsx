"use client";

import { usePathname } from "next/navigation";
import { logout } from "@/app/admin/actions";

export function LogoutButton() {
  const pathname = usePathname();
  // The login page renders inside the same admin layout but has no session
  // to log out of yet — showing this there would be confusing.
  if (pathname === "/admin/login") return null;

  return (
    <form action={logout}>
      <button type="submit" className="text-sm text-foreground-secondary hover:text-foreground">
        Log out
      </button>
    </form>
  );
}
