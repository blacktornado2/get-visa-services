"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get("password") ?? "");
  if (password !== process.env.ADMIN_PASSWORD) return "Incorrect password";

  const store = await cookies();
  store.set("gvs_admin", password, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}
