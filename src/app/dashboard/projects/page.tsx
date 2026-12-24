"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMyProfile } from "@/lib/use-profile";
import { Field, TextareaField, FormMessage, formatDate, type ClientFormState } from "@/components/ui";
import { toDateInput } from "@/lib/dashboard-data";

type ProjectRow = {
  id: string;
  title: string;
  description: string;
  link: string;
  image_url: string;
  completion_date: string | null;
};

function dateOrNull(v: string) {
  return v ? new Date(v).toISOString() : null;
}

export default function ProjectsPage() {
  const { supabase, profile, loading } = useMyProfile();
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !profile) return;
    const { data } = await supabase.from("projects").select("*").eq("user_id", profile.id).order("created_at", { ascending: false });
    if (data) setProjects(data as ProjectRow[]);
  }, [supabase, profile]);

  useEffect(() => {
    load();
  }, [load]);

  async function createProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || !supabase || !profile) return;
    // Capture synchronously: React nulls e.currentTarget after the first await.
    const form = e.currentTarget;
    setPending(true);
    try {
      const fd = new FormData(form);
      const { error } = await supabase.from("projects").insert({
        user_id: profile.id,
        title: String(fd.get("title") || "").trim(),
        description: String(fd.get("description") || "").trim(),
        link: String(fd.get("link") || "").trim(),
        image_url: String(fd.get("imageUrl") || "").trim(),
        completion_date: dateOrNull(String(fd.get("completionDate") || "").trim()),
      });
      setState(error ? { ok: false, message: `Could not add project: ${error.message}` } : { ok: true, message: "Project added." });
      if (!error) {
        form.reset();
        load();
      }
    } catch (err) {
      setState({ ok: false, message: `Could not add project: ${err instanceof Error ? err.message : "Unexpected error"}` });
    } finally {
      setPending(false);
    }
  }

  async function saveEdit(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    if (!supabase || !profile) return;
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("projects")
      .update({
        title: String(fd.get("title") || "").trim(),
        description: String(fd.get("description") || "").trim(),
        link: String(fd.get("link") || "").trim(),
        image_url: String(fd.get("imageUrl") || "").trim(),
        completion_date: dateOrNull(String(fd.get("completionDate") || "").trim()),
      })
      .eq("id", id)
      .eq("user_id", profile.id);
    setState(error ? { ok: false, message: `Could not update: ${error.message}` } : { ok: true, message: "Project updated." });
    if (!error) {
      setEditingId(null);
      load();
    }
  }

  async function deleteProject(id: string) {
    if (!supabase || !profile) return;
    const { error } = await supabase.from("projects").delete().eq("id", id).eq("user_id", profile.id);
    setState(error ? { ok: false, message: `Could not delete: ${error.message}` } : { ok: true, message: "Project deleted." });
    if (!error) load();
  }

  if (loading) return <p className="text-muted">Loading projects...</p>;

  return (
    <main className="py-2">
      <p className="section-kicker">Dashboard</p>
      <h1 className="font-display text-4xl font-bold text-white">Your projects</h1>
      <p className="mt-3 leading-7 text-muted">A private showcase of your work. Only you can manage your projects.</p>

      <div className="mt-8">
        <FormMessage state={state} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={createProject} aria-busy={pending} className="panel h-fit p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">Add a project</h2>
          <Field label="Title" name="title" required placeholder="Project name" />
          <TextareaField label="Description" name="description" rows={4} placeholder="What it is, what you did..." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project link" name="link" placeholder="https://..." />
            <Field label="Image URL" name="imageUrl" placeholder="https://..." />
          </div>
          <Field label="Completion date" name="completionDate" type="date" />
          <button type="submit" disabled={pending} className="btn btn-primary">
            {pending ? (
              <>
                <span aria-hidden="true" className="soft-dial" />
                Adding Project...
              </>
            ) : (
              "Add project"
            )}
          </button>
        </form>

        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Your projects</h2>
          <p className="mt-2 text-sm text-muted">{projects.length} project{projects.length === 1 ? "" : "s"}</p>
          <div className="mt-5 space-y-4">
            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No projects yet. Add your first project.</div>
            ) : (
              projects.map((p) => (
                <div key={p.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-white">{p.title}</p>
                      <p className="mt-1 text-xs text-muted">{p.completion_date ? `Completed ${formatDate(p.completion_date)}` : "No completion date"}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" className="btn btn-ghost !py-1.5 text-sm" onClick={() => setEditingId(editingId === p.id ? null : p.id)}>
                        {editingId === p.id ? "Close" : "Edit"}
                      </button>
                      <button type="button" className="btn btn-danger !py-1.5 text-sm" onClick={() => deleteProject(p.id)}>Delete</button>
                    </div>
                  </div>
                  {p.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted">{p.description}</p>}
                  <div className="mt-3 flex flex-wrap gap-3 text-sm">
                    {p.link && <a href={p.link} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">Project link ↗</a>}
                    {p.image_url && <a href={p.image_url} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">Image ↗</a>}
                  </div>
                  {editingId === p.id && (
                    <form onSubmit={(e) => saveEdit(e, p.id)} className="mt-4 space-y-4 border-t border-line pt-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Title" name="title" required defaultValue={p.title} />
                        <Field label="Completion date" name="completionDate" type="date" defaultValue={toDateInput(p.completion_date)} />
                      </div>
                      <TextareaField label="Description" name="description" rows={3} defaultValue={p.description} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Project link" name="link" defaultValue={p.link} placeholder="https://..." />
                        <Field label="Image URL" name="imageUrl" defaultValue={p.image_url} placeholder="https://..." />
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" className="btn btn-primary !py-2 text-sm">Save changes</button>
                        <button type="button" className="btn btn-ghost text-sm" onClick={() => setEditingId(null)}>Cancel</button>
                      </div>
                    </form>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
