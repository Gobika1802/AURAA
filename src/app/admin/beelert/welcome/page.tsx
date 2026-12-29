"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, FormMessage, formatDate, type ClientFormState } from "@/components/ui";
import { BEELERT_WRITE_HINT } from "@/lib/beelert-admin";

type WelcomePicture = {
  id: string;
  pic_url: string;
  sort_order: number;
  is_active: boolean;
  last_shown_at: string | null;
  created_at: string;
};

export default function AdminBeeLertWelcomePage() {
  const [pictures, setPictures] = useState<WelcomePicture[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase
      .from("welcome_pictures")
      .select("id, pic_url, sort_order, is_active, last_shown_at, created_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (data) setPictures(data as WelcomePicture[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load on mount
    load();
  }, [load]);

  // Close the add-picture modal with Escape.
  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFormOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formOpen]);

  async function addPicture(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const fd = new FormData(e.currentTarget);
    const picUrl = String(fd.get("picUrl") || "").trim();
    if (!picUrl) { setState({ ok: false, message: "Picture URL is required." }); return; }
    const sortOrder = Number(fd.get("sortOrder") || 0) || 0;
    const { error } = await supabase.from("welcome_pictures").insert({ pic_url: picUrl, sort_order: sortOrder });
    setState(error ? { ok: false, message: `Could not add picture: ${error.message}. ${BEELERT_WRITE_HINT}` } : { ok: true, message: "Picture added to the welcome rotation." });
    if (!error) {
      setFormOpen(false);
      load();
    }
  }

  async function toggleActive(pic: WelcomePicture) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("welcome_pictures").update({ is_active: !pic.is_active }).eq("id", pic.id);
    setState(error ? { ok: false, message: `Could not update picture: ${error.message}. ${BEELERT_WRITE_HINT}` } : { ok: true, message: pic.is_active ? "Picture paused — BeeLert will skip it." : "Picture activated." });
    if (!error) load();
  }

  async function deletePicture(pic: WelcomePicture) {
    if (!window.confirm("Remove this picture from the welcome rotation?")) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("welcome_pictures").delete().eq("id", pic.id);
    setState(error ? { ok: false, message: `Could not delete picture: ${error.message}. ${BEELERT_WRITE_HINT}` } : { ok: true, message: "Picture removed." });
    if (!error) load();
  }

  const activeCount = pictures.filter((p) => p.is_active).length;

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher · BeeLert</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Welcome Pictures</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Only Captain Basher can change these. When a new member joins, BeeLert sends the least-recently-shown
            active picture with the welcome message — so all active pictures rotate evenly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/beelert" className="btn btn-secondary">BeeLert DB hub</Link>
          <button type="button" className="btn btn-primary" onClick={() => setFormOpen(true)}>+ Add picture</button>
        </div>
      </div>

      {!formOpen && (
        <div className="mt-8">
          <FormMessage state={state} />
        </div>
      )}

      <section className="panel mt-8 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-white">Rotation</h2>
          {!loading && (
            <span className="badge badge-muted">
              {pictures.length} total · {activeCount} active
            </span>
          )}
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-3 font-semibold">Picture</th>
                <th scope="col" className="px-4 py-3 font-semibold">URL</th>
                <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                <th scope="col" className="px-4 py-3 font-semibold">Last shown</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">Loading pictures...</td>
                </tr>
              ) : pictures.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No welcome pictures yet. Click <span className="font-semibold text-white">+ Add picture</span> (top right) to add the first one — BeeLert welcomes new members with text only until then.
                  </td>
                </tr>
              ) : (
                pictures.map((pic) => (
                  <tr key={pic.id} className="border-b border-line/60 last:border-b-0">
                    <td className="px-4 py-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pic.pic_url} alt="" className="h-12 w-20 rounded-lg border border-line object-cover" />
                    </td>
                    <td className="max-w-[280px] px-4 py-3">
                      <a href={pic.pic_url} target="_blank" rel="noreferrer noopener" className="block truncate text-accent underline" title={pic.pic_url}>
                        {pic.pic_url}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-[#dbe4f0]">{pic.sort_order}</td>
                    <td className="px-4 py-3 text-muted">{pic.last_shown_at ? formatDate(pic.last_shown_at) : "Never"}</td>
                    <td className="px-4 py-3">
                      <span className={pic.is_active ? "badge badge-success" : "badge badge-muted"}>{pic.is_active ? "Active" : "Paused"}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => toggleActive(pic)}>{pic.is_active ? "Pause" : "Activate"}</button>
                        <button type="button" className="btn btn-danger !py-1.5 text-xs" onClick={() => deletePicture(pic)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {formOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:items-center"
          onClick={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}
        >
          <div className="panel w-full max-w-lg p-6" role="dialog" aria-modal="true" aria-label="Add picture">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-white">Add picture</h2>
              <button type="button" className="btn btn-ghost !px-2 !py-1 text-sm" onClick={() => setFormOpen(false)} aria-label="Close">✕</button>
            </div>
            <div className="mt-4">
              <FormMessage state={state} />
            </div>
            <form onSubmit={addPicture} className="mt-5 space-y-4">
              <Field label="Picture URL" name="picUrl" required placeholder="https://..." hint="Image attached to the welcome post (e.g. GitHub raw image URL)." />
              <Field label="Sort order" name="sortOrder" type="number" defaultValue="0" hint="Lower shows earlier when pictures tie on last-shown time." />
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="submit" className="btn btn-primary">Add picture</button>
                <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
