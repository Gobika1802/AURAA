"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMyProfile } from "@/lib/use-profile";
import { Field, TextareaField, FormMessage, type ClientFormState } from "@/components/ui";

type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";
type TaskRow = { id: string; title: string; description: string; status: TaskStatus; position: number };

const COLUMNS: { key: TaskStatus; label: string; hint: string }[] = [
  { key: "PENDING", label: "Pending", hint: "Not started yet" },
  { key: "IN_PROGRESS", label: "In Progress", hint: "Currently working on" },
  { key: "COMPLETED", label: "Completed", hint: "Done" },
];

export default function TasksPage() {
  const { supabase, profile, loading } = useMyProfile();
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | TaskStatus>("ALL");
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !profile) return;
    const { data } = await supabase.from("tasks").select("*").eq("user_id", profile.id).order("position", { ascending: true });
    if (data) setTasks(data as TaskRow[]);
  }, [supabase, profile]);

  useEffect(() => {
    load();
  }, [load]);

  async function nextPosition(status: TaskStatus): Promise<number> {
    if (!supabase || !profile) return 0;
    const { data } = await supabase
      .from("tasks")
      .select("position")
      .eq("user_id", profile.id)
      .eq("status", status)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const max = (data as { position: number } | null)?.position;
    return typeof max === "number" ? max + 1 : 0;
  }

  async function createTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || !supabase || !profile) return;
    // Capture synchronously: React nulls e.currentTarget after the first await.
    const form = e.currentTarget;
    setPending(true);
    try {
      const fd = new FormData(form);
      const status = String(fd.get("status") || "PENDING") as TaskStatus;
      const position = await nextPosition(status);
      const { error } = await supabase.from("tasks").insert({
        user_id: profile.id,
        title: String(fd.get("title") || "").trim(),
        description: String(fd.get("description") || "").trim(),
        status,
        position,
      });
      setState(error ? { ok: false, message: `Could not add task: ${error.message}` } : { ok: true, message: "Task created." });
      if (!error) {
        form.reset();
        load();
      }
    } catch (err) {
      setState({ ok: false, message: `Could not add task: ${err instanceof Error ? err.message : "Unexpected error"}` });
    } finally {
      setPending(false);
    }
  }

  async function moveTask(task: TaskRow, status: TaskStatus) {
    if (!supabase || !profile) return;
    const position = await nextPosition(status);
    const { error } = await supabase.from("tasks").update({ status, position }).eq("id", task.id).eq("user_id", profile.id);
    if (error) setState({ ok: false, message: error.message });
    else load();
  }

  async function saveEdit(e: FormEvent<HTMLFormElement>, task: TaskRow) {
    e.preventDefault();
    if (!supabase || !profile) return;
    const fd = new FormData(e.currentTarget);
    const status = String(fd.get("status") || task.status) as TaskStatus;
    const position = status === task.status ? task.position : await nextPosition(status);
    const { error } = await supabase
      .from("tasks")
      .update({
        title: String(fd.get("title") || "").trim(),
        description: String(fd.get("description") || "").trim(),
        status,
        position,
      })
      .eq("id", task.id)
      .eq("user_id", profile.id);
    setState(error ? { ok: false, message: error.message } : { ok: true, message: "Task updated." });
    if (!error) {
      setEditingId(null);
      load();
    }
  }

  async function deleteTask(id: string) {
    if (!supabase || !profile) return;
    const { error } = await supabase.from("tasks").delete().eq("id", id).eq("user_id", profile.id);
    if (error) setState({ ok: false, message: error.message });
    else load();
  }

  if (loading) return <p className="text-muted">Loading tasks...</p>;

  const pendingCount = tasks.filter((t) => t.status === "PENDING").length;
  const visibleColumns = COLUMNS.filter((c) => filter === "ALL" || c.key === filter);

  return (
    <main className="py-2">
      <p className="section-kicker">Dashboard</p>
      <h1 className="font-display text-4xl font-bold text-white">Your tasks</h1>
      <p className="mt-3 leading-7 text-muted">
        A personal Kanban board. You have <span className="font-semibold text-accent">{pendingCount}</span> pending task{pendingCount === 1 ? "" : "s"}.
      </p>

      <div className="mt-8 space-y-6">
        <section className="panel p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Add a task</h2>
              <p className="mt-2 text-sm text-muted">Tasks are private to your account.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["ALL", "PENDING", "IN_PROGRESS", "COMPLETED"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setFilter(v)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    filter === v ? "border-accent/25 bg-accent/10 text-accent" : "border-line bg-white/[0.02] text-[#cfd8e6]"
                  }`}
                >
                  {v === "ALL" ? "All" : v === "IN_PROGRESS" ? "In Progress" : v.charAt(0) + v.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
          <form onSubmit={createTask} aria-busy={pending} className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr_220px_auto] lg:items-end">
            <Field label="Task title" name="title" required placeholder="What needs to be done?" />
            <Field label="Description (optional)" name="description" placeholder="Extra details" />
            <div>
              <label className="label" htmlFor="new-status">Status</label>
              <select id="new-status" name="status" className="input" defaultValue="PENDING">
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
            <button type="submit" disabled={pending} className="btn btn-primary">
              {pending ? (
                <>
                  <span aria-hidden="true" className="soft-dial" />
                  Adding Task...
                </>
              ) : (
                "Add task"
              )}
            </button>
          </form>
          <div className="mt-3">
            <FormMessage state={state} />
          </div>
        </section>

        <div className={`grid gap-4 ${visibleColumns.length === 1 ? "lg:grid-cols-1" : visibleColumns.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
          {visibleColumns.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            return (
              <section key={col.key} className="panel min-h-[220px] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">{col.label}</h3>
                    <p className="mt-1 text-xs text-muted">{col.hint}</p>
                  </div>
                  <span className={`badge ${col.key === "PENDING" ? "badge-warning" : col.key === "IN_PROGRESS" ? "badge-purple" : "badge-success"}`}>
                    {colTasks.length}
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {colTasks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
                      {col.key === "PENDING" ? "No pending tasks. You're clear." : "No tasks here."}
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <div key={task.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                        <p className="font-semibold text-white">{task.title}</p>
                        {task.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{task.description}</p>}
                        <div className="mt-3 flex flex-wrap gap-2">
                          {col.key !== "PENDING" && (
                            <button type="button" className="btn btn-ghost !px-2 !py-1.5 text-xs" onClick={() => moveTask(task, "PENDING")}>Move to Pending</button>
                          )}
                          {col.key !== "IN_PROGRESS" && (
                            <button type="button" className="btn btn-ghost !px-2 !py-1.5 text-xs" onClick={() => moveTask(task, "IN_PROGRESS")}>Move to In Progress</button>
                          )}
                          {col.key !== "COMPLETED" && (
                            <button type="button" className="btn btn-ghost !px-2 !py-1.5 text-xs" onClick={() => moveTask(task, "COMPLETED")}>Mark Completed</button>
                          )}
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <button type="button" className="btn btn-ghost !px-2 !py-1.5 text-xs" onClick={() => setEditingId(editingId === task.id ? null : task.id)}>
                            {editingId === task.id ? "Close" : "Edit"}
                          </button>
                          <button type="button" className="btn btn-danger !px-2 !py-1.5 text-xs" onClick={() => deleteTask(task.id)}>Delete</button>
                        </div>
                        {editingId === task.id && (
                          <form onSubmit={(e) => saveEdit(e, task)} className="mt-3 space-y-3 border-t border-line pt-3">
                            <Field label="Title" name="title" required defaultValue={task.title} />
                            <TextareaField label="Description" name="description" rows={3} defaultValue={task.description} />
                            <div>
                              <label className="label" htmlFor={`status-${task.id}`}>Status</label>
                              <select id={`status-${task.id}`} name="status" className="input" defaultValue={task.status}>
                                <option value="PENDING">Pending</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="COMPLETED">Completed</option>
                              </select>
                            </div>
                            <div className="flex gap-2">
                              <button type="submit" className="btn btn-primary !py-2 text-sm">Save</button>
                              <button type="button" className="btn btn-ghost text-sm" onClick={() => setEditingId(null)}>Cancel</button>
                            </div>
                          </form>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
