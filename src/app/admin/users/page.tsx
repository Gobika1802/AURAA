"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { ALL_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS, type UserRole } from "@/lib/dashboard-data";
import { Field, FormMessage, formatDate, type ClientFormState } from "@/components/ui";

type AdminUser = {
  id: string;
  email: string;
  display_name: string;
  handle: string;
  role: UserRole;
  origin_clan: string;
  // BeeLert birthday wishes (migration 08): both must be set.
  birthday: string | null;
  discord_user_id: string | null;
  joined_at: string;
};

const ROLE_BADGE: Record<UserRole, string> = {
  CAPTAIN: "badge badge-accent",
  BASHER: "badge badge-success",
  MEMBER: "badge badge-warning",
  GUEST: "badge badge-muted",
};

// Captain-only (AdminGuard on /admin/*): a scannable roster table —
// identity, email, role, joined, BeeLert wish state. Clicking Edit opens
// one focused form (Profile / Access / BeeLert wish) where every field
// is editable; Delete stays on the row. Own role + email stay locked in
// the form so the Captain can't lock themselves out (checks match by email).
// New sign-ups arrive as GUEST; promote from here (or via SQL).
export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [search, setSearch] = useState("");
  const [myEmail, setMyEmail] = useState("");
  const [editing, setEditing] = useState<AdminUser | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    // birthday/discord_user_id come from migration 08; fall back to the
    // older column list so this page still works before it is applied.
    const fullQuery = await supabase
      .from("users")
      .select("id, email, display_name, handle, role, origin_clan, birthday, discord_user_id, joined_at")
      .order("created_at", { ascending: true });
    const usersQuery =
      fullQuery.error && /birthday|discord_user_id/.test(fullQuery.error.message || "")
        ? await supabase
            .from("users")
            .select("id, email, display_name, handle, role, origin_clan, joined_at")
            .order("created_at", { ascending: true })
        : fullQuery;
    const { data: sessionData } = await supabase.auth.getSession();
    setMyEmail(sessionData.session?.user.email?.toLowerCase() || "");
    if (usersQuery.data) {
      const rows = (usersQuery.data as Partial<AdminUser>[]).map((u) => ({
        birthday: null,
        discord_user_id: null,
        ...u,
      })) as AdminUser[];
      setUsers(rows);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time users load on mount
    load();
  }, [load]);

  // Close the edit modal with Escape.
  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setEditing(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing]);

  async function submitEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const fd = new FormData(e.currentTarget);
    const isSelf = editing.email.toLowerCase() === myEmail;
    const get = (name: string) => String(fd.get(name) || "").trim();
    const displayName = get("displayName") || editing.display_name;
    const handle = (get("handle") || editing.handle).toLowerCase();
    const email = (isSelf ? editing.email : get("email") || editing.email).toLowerCase();
    const joinedDate = get("joinedDate") || editing.joined_at.slice(0, 10);
    const role = (isSelf ? editing.role : get("role") || editing.role) as UserRole;
    const birthday = get("birthday");
    const discordUserId = get("discordUserId");

    if (!displayName) {
      setState({ ok: false, message: "Display name can't be empty." });
      return;
    }
    if (!/^[a-z0-9_]+$/.test(handle)) {
      setState({ ok: false, message: "Handle must be lowercase letters, numbers, and underscores only." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setState({ ok: false, message: `"${email}" doesn't look like a valid email address.` });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(joinedDate)) {
      setState({ ok: false, message: "Joined date must be a valid date." });
      return;
    }
    if (users.some((u) => u.id !== editing.id && u.email.toLowerCase() === email)) {
      setState({ ok: false, message: `${email} already belongs to another account — pick a different email.` });
      return;
    }
    if (users.some((u) => u.id !== editing.id && u.handle.toLowerCase() === handle)) {
      setState({ ok: false, message: `@${handle} is already taken by another account — pick a different handle.` });
      return;
    }
    if (discordUserId && !/^\d+$/.test(discordUserId)) {
      setState({ ok: false, message: "Discord user ID must be digits only (right-click the member in Discord → Copy User ID)." });
      return;
    }
    if (birthday && !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) {
      setState({ ok: false, message: "Birthday must be a valid date." });
      return;
    }

    const { error } = await supabase
      .from("users")
      .update({
        display_name: displayName,
        handle,
        email,
        role,
        // Date input is date-only; noon UTC avoids a display day-shift.
        joined_at: `${joinedDate}T12:00:00.000Z`,
        origin_clan: get("originClan"),
        birthday: birthday || null,
        discord_user_id: discordUserId || null,
      })
      .eq("id", editing.id);
    if (error) {
      setState({ ok: false, message: `Could not save edits for ${editing.email}: ${error.message} (apply migrations 13+14+18 for captain edits)` });
      return;
    }
    const wishOn = Boolean(birthday && discordUserId);
    const emailChanged = email !== editing.email.toLowerCase();
    setState({
      ok: true,
      message:
        `${displayName} saved.` +
        (wishOn ? " Birthday wish ON (07:00 IST)." : " (Birthday wish needs BOTH birthday and Discord ID.)") +
        (emailChanged ? ` Note: profile email changed to ${email}, but their Supabase Auth login email is still ${editing.email} — update it in the Supabase dashboard too, or their next login creates a fresh Guest profile.` : ""),
    });
    setEditing(null);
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
          u.handle.toLowerCase().includes(q) ||
          (u.discord_user_id || "").toLowerCase().includes(q),
      )
    : users;
  const counts = Object.fromEntries(ALL_ROLES.map((r) => [r, users.filter((u) => u.role === r).length]));
  const editingIsSelf = editing ? editing.email.toLowerCase() === myEmail : false;

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Users &amp; Roles</h1>
          <p className="mt-3 text-muted">New accounts start as Guests. Click Edit on any member to change everything — no SQL needed.</p>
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
          placeholder="Search by name, handle, email, or Discord ID..."
          className="input max-w-md"
          aria-label="Search users"
        />
      </div>

      <section className="panel mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-white">All accounts</h2>
          {!loading && <span className="badge badge-muted">{visible.length} shown</span>}
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-3 font-semibold">Member</th>
                <th scope="col" className="px-4 py-3 font-semibold">Email</th>
                <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                <th scope="col" className="px-4 py-3 font-semibold">Birthday wish</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">Loading users...</td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">No accounts match your search.</td>
                </tr>
              ) : (
                visible.map((user) => {
                  const isSelf = user.email.toLowerCase() === myEmail;
                  const wishOn = Boolean(user.birthday && user.discord_user_id);
                  return (
                    <tr key={user.id} className="border-b border-line/60 last:border-b-0">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent/20 bg-accent/15 font-display text-sm font-bold uppercase text-accent">
                            {user.display_name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-white">
                              {user.display_name}
                              {isSelf && <span className="badge badge-accent ml-2">You</span>}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">@{user.handle}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#dbe4f0]">{user.email}</td>
                      <td className="px-4 py-3">
                        <span className={ROLE_BADGE[user.role] || "badge badge-muted"}>{ROLE_LABELS[user.role] ?? user.role}</span>
                      </td>
                      <td className="px-4 py-3 text-muted">{formatDate(user.joined_at)}</td>
                      <td className="px-4 py-3">
                        {wishOn ? (
                          <span className="badge badge-success">On</span>
                        ) : (
                          <span className="badge badge-muted">Off</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button type="button" className="btn btn-secondary !py-1.5 text-xs" onClick={() => setEditing(user)}>Edit</button>
                          {!isSelf && (
                            <button type="button" className="btn btn-danger !py-1.5 text-xs" onClick={() => deleteUser(user)}>Delete</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-5 text-xs leading-6 text-muted">
          Click <span className="font-semibold text-white">Edit</span> to change anything on a member — name, handle, email,
          joined date, role, home clan, birthday, and Discord ID. Your own role and email stay locked in the form so you
          can&apos;t accidentally lock yourself out of admin. Changing a member&apos;s email here only changes their profile row —
          their Supabase Auth login email stays the old one, so update that in the Supabase dashboard too.
        </p>
      </section>

      {editing && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:items-center"
          onClick={(e) => { if (e.target === e.currentTarget) setEditing(null); }}
        >
          <div className="panel w-full max-w-2xl p-6" role="dialog" aria-modal="true" aria-label={`Edit ${editing.display_name}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Edit member</h2>
                <p className="mt-1 text-sm text-muted">{editing.display_name} · @{editing.handle}</p>
              </div>
              <button type="button" className="btn btn-ghost !px-2 !py-1 text-sm" onClick={() => setEditing(null)} aria-label="Close">✕</button>
            </div>
            <div className="mt-4">
              <FormMessage state={state} />
            </div>

            {/* key remounts fields so defaults always match the opened member */}
            <form key={editing.id} onSubmit={submitEdit} className="mt-6 space-y-7">
              <section>
                <h3 className="font-semibold text-white">Profile</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Display name" name="displayName" required defaultValue={editing.display_name} />
                  <Field label="Handle" name="handle" required defaultValue={editing.handle} hint="Lowercase letters, numbers, underscores. Used in their /members URL." />
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Email"
                    name="email"
                    type="email"
                    defaultValue={editing.email}
                    disabled={editingIsSelf}
                    hint={editingIsSelf ? "Your own email is locked — captain checks match by email." : "Profile email only. Also update Supabase Auth login email if this changed."}
                  />
                  <Field label="Joined date" name="joinedDate" type="date" required defaultValue={editing.joined_at.slice(0, 10)} />
                </div>
              </section>

              <section>
                <h3 className="font-semibold text-white">Access</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="editRole" className="label">Role{editingIsSelf ? " (locked for yourself)" : ""}</label>
                    <select id="editRole" name="role" className="input" defaultValue={editing.role} disabled={editingIsSelf}>
                      {ALL_ROLES.map((role) => (
                        <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                      ))}
                    </select>
                  </div>
                  <Field label="Home clan" name="originClan" defaultValue={editing.origin_clan} placeholder={editing.role === "MEMBER" ? "Partner clan name" : "Home clan (optional)"} />
                </div>
              </section>

              <section>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-white">BeeLert birthday wish</h3>
                  {editing.birthday && editing.discord_user_id ? (
                    <span className="badge badge-success">On</span>
                  ) : (
                    <span className="badge badge-muted">Off</span>
                  )}
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Birthday" name="birthday" type="date" defaultValue={editing.birthday ?? ""} hint="BeeLert wishes at 07:00 IST when birthday + Discord ID are both set." />
                  <Field label="Discord user ID" name="discordUserId" defaultValue={editing.discord_user_id ?? ""} placeholder="Numeric Discord ID" hint="Discord Developer Mode on → right-click member → Copy User ID." />
                </div>
              </section>

              <div className="flex flex-wrap gap-2 border-t border-line pt-5">
                <button type="submit" className="btn btn-primary">Save changes</button>
                <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
