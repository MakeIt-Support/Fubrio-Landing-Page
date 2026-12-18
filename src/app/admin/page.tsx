import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Fubrio Admin",
  description: "Fubrio admin dashboard.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminApp />;
}
