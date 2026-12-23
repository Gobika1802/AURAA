import { AdminGuard } from "@/components/admin-guard";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const captainEmail = process.env.CAPTAIN_EMAIL || "";
  return <AdminGuard captainEmail={captainEmail}>{children}</AdminGuard>;
}
