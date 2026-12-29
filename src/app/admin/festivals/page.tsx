"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, FormMessage, type ClientFormState } from "@/components/ui";
import { BEELERT_WRITE_HINT, formatYmd, todayIst } from "@/lib/beelert-admin";

type Festival = {
  id: string;
  name: string;
  festival_date: string;
  emoji: string;
  type: string;
  year: number | null;
  pic_url: string | null;
};

/** Shift a YYYY-MM-DD date one year ahead (29 Feb clamps to 28 Feb). */
function addOneYear(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso;
  const y = Number(m[1]) + 1;
  const mo = Number(m[2]);
  let d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1) d = 28; // Feb 29 -> Feb 28 in non-leap years
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${y}-${pad(mo)}-${pad(d)}`;
}

const WRITE_HINT = BEELERT_WRITE_HINT;

export default function AdminFestivalsPage() {
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [loading, setLoading] = useState(true);
  // Add/Edit form modal: editing=null + formOpen=true means "add new".
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Festival | null>(null);
  const [rolling, setRolling] = useState(false);
  const today = todayIst();

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const full = await supabase
      .from("festivals")
      .select("id, name, festival_date, emoji, type, year, pic_url")
      .order("festival_date", { ascending: true });
    const res =
      full.error && /pic_url/.test(full.error.message || "")
        ? await supabase
            .from("festivals")
            .select("id, name, festival_date, emoji, type, year")
            .order("festival_date", { ascending: true })
        : full;
    if (res.data) setFestivals(res.data as Festival[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load on mount
    load();
  }, [load]);

  // Close the form modal with Escape.
  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeForm(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formOpen]);

  function openAddForm() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEditForm(festival: Festival) {
    setEditing(festival);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
  }

  function rowFromForm(fd: FormData) {
    const dateValue = String(fd.get("festivalDate") || "").trim();
    return {
      name: String(fd.get("festivalName") || "").trim(),
      festival_date: dateValue,
      emoji: String(fd.get("emoji") || "").trim() || "🎉",
      type: String(fd.get("type") || "").trim(),
      pic_url: String(fd.get("festivalPicUrl") || "").trim(),
      // Year always mirrors the date so the two never drift apart.
      year: /^\d{4}-/.test(dateValue) ? Number(dateValue.slice(0, 4)) : null,
    };
  }

  async function submitForm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const row = rowFromForm(new FormData(e.currentTarget));
    const isEdit = Boolean(editing);
    let { error } = isEdit
      ? await supabase.from("festivals").update(row).eq("id", editing!.id)
      : await supabase.from("festivals").insert(row);
    if (error && /pic_url/.test(error.message || "")) {
      const withoutPic: Record<string, unknown> = { ...row };
      delete withoutPic.pic_url;
      ({ error } = isEdit
        ? await supabase.from("festivals").update(withoutPic).eq("id", editing!.id)
        : await supabase.from("festivals").insert(withoutPic));
    }
    setState(
      error
        ? { ok: false, message: `Could not ${isEdit ? "update" : "add"} festival: ${error.message}. ${WRITE_HINT}` }
        : { ok: true, message: isEdit ? "Festival updated." : "Festival added. BeeLert will greet on this date at 06:00 IST." },
    );
    if (!error) {
      closeForm();
      load();
    }
  }

  async function deleteFestival(festival: Festival) {
    if (!window.confirm(`Delete "${festival.name}" (${formatYmd(festival.festival_date)})? The bot will no longer greet on this festival.`)) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("festivals").delete().eq("id", festival.id);
    setState(error ? { ok: false, message: `Could not delete festival: ${error.message}. ${WRITE_HINT}` } : { ok: true, message: "Festival deleted." });
    if (!error) load();
  }

  async function rollAllOneYear() {
    if (!festivals.length) return;
    if (!window.confirm(`Move all ${festivals.length} festival dates one year ahead? Use this every January so BeeLert keeps greeting.`)) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setRolling(true);
    let moved = 0;
    for (const f of festivals) {
      const next = addOneYear(f.festival_date);
      const { error } = await supabase
        .from("festivals")
        .update({ festival_date: next, year: Number(next.slice(0, 4)) })
        .eq("id", f.id);
      if (error) {
        setState({ ok: false, message: `Rolled ${moved} festival(s), then failed on "${f.name}": ${error.message}. ${WRITE_HINT}` });
        setRolling(false);
        load();
        return;
      }
      moved += 1;
    }
    setRolling(false);
    setState({ ok: true, message: `All ${moved} festival dates moved one year ahead.` });
    load();
  }

  const upcomingCount = festivals.filter((f) => f.festival_date >= today).length;

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Manage Festivals</h1>
          <p className="mt-3 text-muted">
            Only Captain Basher can create, edit, or delete festivals. BeeLert reads this table from the Aura DB
            and sends the greeting at 06:00 IST on the exact festival date.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={rollAllOneYear}
            disabled={rolling || festivals.length === 0}
            title="Move every date one year ahead (run each January — the bot matches the full date)"
          >
            {rolling ? "Rolling dates…" : "Roll all dates +1 year"}
          </button>
          <Link href="/admin" className="btn btn-secondary">Admin overview</Link>
          <button type="button" className="btn btn-primary" onClick={openAddForm}>+ Add festival</button>
        </div>
      </div>

      {!formOpen && (
        <div className="mt-8">
          <FormMessage state={state} />
        </div>
      )}

      <section className="panel mt-8 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-white">Festivals</h2>
          {!loading && (
            <span className="badge badge-muted">
              {festivals.length} total · {upcomingCount} upcoming
            </span>
          )}
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-3 font-semibold">Festival</th>
                <th scope="col" className="px-4 py-3 font-semibold">Date</th>
                <th scope="col" className="px-4 py-3 font-semibold">Type</th>
                <th scope="col" className="px-4 py-3 font-semibold">Picture</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">Loading festivals...</td>
                </tr>
              ) : festivals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No festivals in the database yet. Click <span className="font-semibold text-white">+ Add festival</span> (top right) to add the first one.
                  </td>
                </tr>
              ) : (
                festivals.map((f) => {
                  const upcoming = f.festival_date >= today;
                  return (
                    <tr key={f.id} className="border-b border-line/60 last:border-b-0">
                      <td className="px-4 py-3 font-semibold text-white">
                        {f.emoji} {f.name}
                        {f.year ? <span className="ml-2 text-xs font-normal text-muted">{f.year}</span> : null}
                      </td>
                      <td className="px-4 py-3 text-[#dbe4f0]">{formatYmd(f.festival_date)}</td>
                      <td className="px-4 py-3 text-muted">{f.type || "—"}</td>
                      <td className="px-4 py-3">
                        {f.pic_url ? (
                          <a href={f.pic_url} target="_blank" rel="noreferrer noopener" className="text-accent underline">Wish picture ↗</a>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={upcoming ? "badge badge-muted" : "badge badge-muted opacity-60"}>
                          {upcoming ? "Upcoming" : "Past"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => openEditForm(f)}>Edit</button>
                          <button type="button" className="btn btn-danger !py-1.5 text-xs" onClick={() => deleteFestival(f)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {formOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:items-center"
          onClick={(e) => { if (e.target === e.currentTarget) closeForm(); }}
        >
          <div className="panel w-full max-w-lg p-6" role="dialog" aria-modal="true" aria-label={editing ? "Edit festival" : "Add festival"}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-white">{editing ? "Edit festival" : "Add festival"}</h2>
              <button type="button" className="btn btn-ghost !px-2 !py-1 text-sm" onClick={closeForm} aria-label="Close">✕</button>
            </div>
            <div className="mt-4">
              <FormMessage state={state} />
            </div>
            {/* key remounts the fields so defaults always match the opened festival */}
            <form key={editing?.id ?? "new"} onSubmit={submitForm} className="mt-5 space-y-4">
              <Field label="Festival name" name="festivalName" required defaultValue={editing?.name || ""} placeholder="e.g. Pongal" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Festival date" name="festivalDate" type="date" required defaultValue={editing?.festival_date || ""} hint="Year is set automatically from this date." />
                <Field label="Emoji" name="emoji" defaultValue={editing?.emoji || ""} placeholder="🎉" hint="Shown in the bot greeting." />
              </div>
              <Field label="Type" name="type" defaultValue={editing?.type || ""} placeholder="hindu / muslim / christian / global" />
              <Field label="Festival wish picture URL" name="festivalPicUrl" defaultValue={editing?.pic_url ?? ""} placeholder="https://..." hint="Attached to the festival wish post (e.g. GitHub raw image URL)." />
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="submit" className="btn btn-primary">{editing ? "Save changes" : "Add festival"}</button>
                <button type="button" className="btn btn-ghost" onClick={closeForm}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
