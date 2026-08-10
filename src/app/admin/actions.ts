"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function logout(): Promise<void> {
  const store = await cookies();
  store.delete("gvs_admin");
  redirect("/admin/login");
}
