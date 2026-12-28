"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, FormMessage, type ClientFormState } from "@/components/ui";

type Festival = {
  id: string;
  name: string;
  festival_date: string;
  emoji: string;
  type: string;
  year: number | null;
  pic_url: string | null;
};

/** Parse "YYYY-MM-DD" by parts (no timezone shift) and render it readably. */
function formatFestivalDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso || "Date TBA";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function todayIst(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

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

const WRITE_HINT =
  "If this keeps failing, the signed-in email must be the captain email allowed by the festivals RLS policy (migration 08).";

export default function AdminFestivalsPage() {
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Festival | null>(null);
  const [rolling, setRolling] = useState(false);
  const today = todayIst();

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    let res: any = await supabase
      .from("festivals")
      .select("id, name, festival_date, emoji, type, year, pic_url")
      .order("festival_date", { ascending: true });
    if (res.error && /pic_url/.test(res.error.message || "")) {
      res = await supabase
        .from("festivals")
        .select("id, name, festival_date, emoji, type, year")
        .order("festival_date", { ascending: true });
    }
    if (res.data) setFestivals(res.data as Festival[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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

  async function createFestival(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const row = rowFromForm(new FormData(e.currentTarget));
    let { error } = await supabase.from("festivals").insert(row);
    if (error && /pic_url/.test(error.message || "")) {
      const { pic_url: _drop, ...withoutPic } = row;
      ({ error } = await supabase.from("festivals").insert(withoutPic));
    }
    setState(
      error
        ? { ok: false, message: `Could not add festival: ${error.message}. ${WRITE_HINT}` }
        : { ok: true, message: "Festival added. BeeLert will greet on this date at 08:00 IST." },
    );
    if (!error) {
      e.currentTarget.reset();
      load();
    }
  }

  async function saveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const row = rowFromForm(new FormData(e.currentTarget));
    let { error } = await supabase.from("festivals").update(row).eq("id", editing.id);
    if (error && /pic_url/.test(error.message || "")) {
      const { pic_url: _drop, ...withoutPic } = row;
      ({ error } = await supabase.from("festivals").update(withoutPic).eq("id", editing.id));
    }
    setState(error ? { ok: false, message: `Could not update festival: ${error.message}. ${WRITE_HINT}` } : { ok: true, message: "Festival updated." });
    if (!error) {
      setEditing(null);
      load();
    }
  }

  async function deleteFestival(festival: Festival) {
    if (!window.confirm(`Delete "${festival.name}" (${formatFestivalDate(festival.festival_date)})? The bot will no longer greet on this festival.`)) return;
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
            and sends the greeting at 08:00 IST on the exact festival date.
          </p>
        </div>
        <Link href="/admin" className="btn btn-secondary">Admin overview</Link>
      </div>

      <div className="mt-8">
        <FormMessage state={state} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Add festival</h2>
          <form onSubmit={createFestival} className="mt-5 space-y-4">
            <Field label="Festival name" name="festivalName" required placeholder="e.g. Pongal" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Festival date" name="festivalDate" type="date" required hint="Year is set automatically from this date." />
              <Field label="Emoji" name="emoji" placeholder="🎉" hint="Shown in the bot greeting." />
            </div>
            <Field label="Type" name="type" placeholder="hindu / muslim / christian / global" />
            <Field label="Festival wish picture URL" name="festivalPicUrl" placeholder="https://..." hint="Attached to the festival wish post (e.g. GitHub raw image URL)." />
            <button type="submit" className="btn btn-primary">Add festival</button>
          </form>

          <h2 className="mt-10 font-display text-2xl font-bold text-white">Year rollover</h2>
          <p className="mt-2 text-sm text-muted">
            The bot matches the full date (e.g. 2027-01-14), so move every date one year ahead each January.
          </p>
          <button
            type="button"
            className="btn btn-secondary mt-4"
            onClick={rollAllOneYear}
            disabled={rolling || festivals.length === 0}
          >
            {rolling ? "Rolling dates…" : "Roll all dates +1 year"}
          </button>
        </section>

        <section className="panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-white">Festivals</h2>
            {!loading && (
              <span className="badge badge-muted">
                {festivals.length} total · {upcomingCount} upcoming
              </span>
            )}
          </div>
          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-muted">Loading festivals...</p>
            ) : festivals.length === 0 ? (
              <p className="text-sm text-muted">No festivals in the database yet. Add the first one.</p>
            ) : (
              festivals.map((f) => {
                const upcoming = f.festival_date >= today;
                return (
                  <div key={f.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">
                          {f.emoji} {f.name}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {formatFestivalDate(f.festival_date)}
                          {f.type ? ` · ${f.type}` : ""}
                          {f.year ? ` · ${f.year}` : ""}
                        </p>
                        {f.pic_url ? (
                          <p className="mt-1 text-xs text-muted">
                            <a href={f.pic_url} target="_blank" rel="noreferrer noopener" className="underline">Wish picture ↗</a>
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={upcoming ? "badge badge-muted" : "badge badge-muted opacity-60"}>
                          {upcoming ? "Upcoming" : "Past"}
                        </span>
                        <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setEditing(editing?.id === f.id ? null : f)}>Edit</button>
                        <button type="button" className="btn btn-danger !py-1.5 text-xs" onClick={() => deleteFestival(f)}>Delete</button>
                      </div>
                    </div>
                    {editing?.id === f.id && (
                      <form onSubmit={saveEdit} className="mt-4 space-y-4 border-t border-line pt-4">
                        <Field label="Festival name" name="festivalName" required defaultValue={f.name} />
                        <div className="grid gap-4 sm:grid-cols-2">
                          <Field label="Festival date" name="festivalDate" type="date" required defaultValue={f.festival_date} />
                          <Field label="Emoji" name="emoji" defaultValue={f.emoji} />
                        </div>
                        <Field label="Type" name="type" defaultValue={f.type} placeholder="hindu / muslim / christian / global" />
                        <Field label="Festival wish picture URL" name="festivalPicUrl" defaultValue={f.pic_url ?? ""} placeholder="https://..." hint="Attached to the festival wish post." />
                        <div className="flex gap-2">
                          <button type="submit" className="btn btn-primary !py-2 text-sm">Save changes</button>
                          <button type="button" className="btn btn-ghost text-sm" onClick={() => setEditing(null)}>Cancel</button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
