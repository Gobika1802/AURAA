import { AdminGuard } from "@/components/admin-guard";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Captain check is DB role-based (public.users.role), handled in AdminGuard.
  return <AdminGuard>{children}</AdminGuard>;
}
