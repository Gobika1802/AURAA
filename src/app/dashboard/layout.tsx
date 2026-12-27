import { RoleGate } from "@/components/role-gate";

// Dashboard pages render inside AppChrome's side-nav layout (see src/components/app-chrome.tsx).
// Auth for /dashboard/* is enforced there: logged-out users are redirected to /login.
// RoleGate additionally hides the personal-workspace pages from MEMBER accounts
// (event-registration only); RLS in migration 14 enforces the same in the DB.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate>{children}</RoleGate>;
}
