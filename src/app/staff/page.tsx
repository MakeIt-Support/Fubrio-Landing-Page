import type { Metadata } from "next";
import { StaffApp } from "@/components/admin/StaffApp";

export const metadata: Metadata = {
  title: "Fubrio Staff",
  description: "Fubrio staff dashboard.",
  robots: { index: false, follow: false },
};

export default function StaffPage() {
  return <StaffApp />;
}
