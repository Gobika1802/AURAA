"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { ALL_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS, type UserRole } from "@/lib/dashboard-data";
import { FormMessage, formatDate, type ClientFormState } from "@/components/ui";

type AdminUser = {
  id: string;
  email: string;
  display_name: string;
  handle: string;
  role: UserRole;
  origin_clan: string;
  joined_at: string;
};

// Captain-only (AdminGuard on /admin/*): list every account and change roles.
// New sign-ups arrive as GUEST; promote from here (or via SQL — the guard
// trigger in migration 14 only lets a Captain change roles through the API).
export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [search, setSearch] = useState("");
  const [myEmail, setMyEmail] = useState("");
  const [originDrafts, setOriginDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const [{ data }, { data: sessionData }] = await Promise.all([
      supabase
        .from("users")
        .select("id, email, display_name, handle, role, origin_clan, joined_at")
        .order("created_at", { ascending: true }),
      supabase.auth.getSession(),
    ]);
    setMyEmail(sessionData.session?.user.email?.toLowerCase() || "");
    if (data) {
      const rows = data as AdminUser[];
      setUsers(rows);
      setOriginDrafts(Object.fromEntries(rows.map((u) => [u.id, u.origin_clan ?? ""])));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time users load on mount
    load();
  }, [load]);

  async function setRole(user: AdminUser, role: UserRole) {
    if (role === user.role) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("users").update({ role }).eq("id", user.id);
    if (error) {
      setState({ ok: false, message: `Could not change role for ${user.email}: ${error.message} (apply migrations 13+14 for captain role updates)` });
      return;
    }
    setState({ ok: true, message: `${user.display_name} (@${user.handle}) is now ${ROLE_LABELS[role]}.` });
    load();
  }

  async function saveOriginClan(user: AdminUser) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const originClan = (originDrafts[user.id] ?? "").trim();
    const { error } = await supabase.from("users").update({ origin_clan: originClan }).eq("id", user.id);
    if (error) {
      setState({ ok: false, message: `Could not save home clan for ${user.email}: ${error.message}` });
      return;
    }
    setState({ ok: true, message: `Home clan saved for ${user.display_name}.` });
    load();
  }

  async function deleteUser(user: AdminUser) {
    const confirmed = window.confirm(
      `Delete the profile for ${user.display_name} (${user.email})?\n\nThis removes their profile, projects, tasks, and event registrations. Their login account stays in Supabase Auth, so a fresh Guest profile is recreated if they sign in again.`,
    );
    if (!confirmed) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("users").delete().eq("id", user.id);
    if (error) {
      setState({ ok: false, message: `Could not delete ${user.email}: ${error.message} (apply migrations 13+14 for captain delete)` });
      return;
    }
    setState({ ok: true, message: `Profile deleted for ${user.display_name}.` });
    load();
  }

  const q = search.trim().toLowerCase();
  const visible = q
    ? users.filter(
        (u) =>
          u.display_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.handle.toLowerCase().includes(q),
      )
    : users;
  const counts = Object.fromEntries(ALL_ROLES.map((r) => [r, users.filter((u) => u.role === r).length]));

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Users &amp; Roles</h1>
          <p className="mt-3 text-muted">New accounts start as Guests. Promote from here — no SQL needed.</p>
        </div>
        <Link href="/admin" className="btn btn-secondary">Admin overview</Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ALL_ROLES.map((role) => (
          <div key={role} className="panel p-5">
            <p className="text-sm text-muted">{ROLE_LABELS[role]}s</p>
            <p className="mt-1 font-display text-3xl font-bold text-white">{loading ? "—" : counts[role]}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{ROLE_DESCRIPTIONS[role]}</p>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <FormMessage state={state} />
      </div>

      <div className="mt-6">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, handle, or email..."
          className="input max-w-md"
          aria-label="Search users"
        />
      </div>

      <section className="panel mt-6 p-6">
        <h2 className="font-display text-2xl font-bold text-white">All accounts ({visible.length})</h2>
        <div className="mt-5 space-y-4">
          {loading ? (
            <p className="text-sm text-muted">Loading users...</p>
          ) : visible.length === 0 ? (
            <p className="text-sm text-muted">No accounts match.</p>
          ) : (
            visible.map((user) => {
              const isSelf = user.email.toLowerCase() === myEmail;
              return (
                <div key={user.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-white">
                        {user.display_name} <span className="text-sm font-normal text-muted">@{user.handle}</span>
                        {isSelf && <span className="badge badge-accent ml-2">You</span>}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {user.email} · joined {formatDate(user.joined_at)}
                      </p>
                    </div>
                    <span className="badge badge-muted">{ROLE_LABELS[user.role] ?? user.role}</span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-end gap-3">
                    <div>
                      <label htmlFor={`role-${user.id}`} className="label">Role</label>
                      <select
                        id={`role-${user.id}`}
                        className="input !w-auto"
                        value={user.role}
                        disabled={isSelf}
                        title={isSelf ? "You can't change your own role here — use the DB if you really mean it." : undefined}
                        onChange={(e) => setRole(user, e.target.value as UserRole)}
                      >
                        {ALL_ROLES.map((role) => (
                          <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                        ))}
                      </select>
                    </div>
                    {user.role === "MEMBER" && (
                      <div className="flex items-end gap-2">
                        <div>
                          <label htmlFor={`origin-${user.id}`} className="label">Home clan</label>
                          <input
                            id={`origin-${user.id}`}
                            className="input !w-56"
                            value={originDrafts[user.id] ?? ""}
                            onChange={(e) => setOriginDrafts((d) => ({ ...d, [user.id]: e.target.value }))}
                            placeholder="Partner clan name"
                          />
                        </div>
                        <button type="button" className="btn btn-secondary !py-2 text-sm" onClick={() => saveOriginClan(user)}>Save clan</button>
                      </div>
                    )}
                    {!isSelf && (
                      <button type="button" className="btn btn-danger !py-2 text-sm" onClick={() => deleteUser(user)}>Delete profile</button>
                    )}
                  </div>
                  {isSelf && <p className="mt-2 text-xs text-muted">Your own role is locked here so the Captain can&apos;t accidentally lock themselves out of admin.</p>}
                </div>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
