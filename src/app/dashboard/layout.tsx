// Dashboard pages render inside AppChrome's side-nav layout (see src/components/app-chrome.tsx).
// Auth for /dashboard/* is enforced there: logged-out users are redirected to /login.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
