import type { Metadata } from "next";
import { LogoutButton } from "@/components/admin/LogoutButton";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[1200px] px-8 py-10">
      <div className="mb-6 flex justify-end">
        <LogoutButton />
      </div>
      {children}
    </div>
  );
}
