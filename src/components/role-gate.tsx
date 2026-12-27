"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useMyProfile } from "@/lib/use-profile";
import { hasDashboardAccess } from "@/lib/dashboard-data";

// Dashboard sub-routes that need a personal workspace (CAPTAIN/BASHER/GUEST).
// MEMBER (partner-clan) accounts are login + event-registration only, so
// these pages render an explanation instead. /dashboard (overview) and
// /dashboard/profile stay reachable for every role; the overview itself is
// role-aware. RLS in migration 14 enforces the same rule in the database —
// this gate is the friendly UI layer, not the security boundary.
const DASHBOARD_GATED_PREFIXES = [
  "/dashboard/projects",
  "/dashboard/tasks",
  "/dashboard/certificates",
  "/dashboard/roadmap",
];

export function RoleGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { profile, loading } = useMyProfile();

  const gated = DASHBOARD_GATED_PREFIXES.some((p) => pathname.startsWith(p));
  if (!gated || loading || !profile) return <>{children}</>;
  if (hasDashboardAccess(profile.role)) return <>{children}</>;

  return (
    <main className="py-2">
      <p className="section-kicker">Member access</p>
      <h1 className="font-display text-4xl font-bold text-white">No personal dashboard for Members</h1>
      <p className="mt-3 max-w-2xl leading-7 text-muted">
        Your account is a <span className="font-semibold text-white">Member</span> (partner-clan) account: you can
        login and register for clan events, but projects, tasks, certificates, and roadmaps are part of the
        Basher/Guest personal workspace.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/events" className="btn btn-primary">Register for an event</Link>
        <Link href="/dashboard" className="btn btn-secondary">My registrations</Link>
        <Link href="/join" className="btn btn-ghost">Apply to join as a Basher</Link>
      </div>
    </main>
  );
}
