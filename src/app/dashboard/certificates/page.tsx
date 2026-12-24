"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMyProfile } from "@/lib/use-profile";
import { Field, FormMessage, formatDate, type ClientFormState } from "@/components/ui";
import { formatBytes } from "@/lib/dashboard-data";

type CertificateRow = {
  id: string;
  title: string;
  issuer: string;
  issue_date: string | null;
  file_name: string;
  file_path: string;
  file_size: number;
  created_at: string;
};

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);

export default function CertificatesPage() {
  const { supabase, profile, loading } = useMyProfile();
  const [certificates, setCertificates] = useState<CertificateRow[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !profile) return;
    const { data } = await supabase.from("certificates").select("*").eq("user_id", profile.id).order("created_at", { ascending: false });
    if (data) setCertificates(data as CertificateRow[]);
  }, [supabase, profile]);

  useEffect(() => {
    load();
  }, [load]);

  async function createCertificate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || !supabase || !profile) return;
    // Capture synchronously: React nulls e.currentTarget after the first await.
    const form = e.currentTarget;
    setPending(true);
    setState({ ok: false, message: "" });

    try {
      const fd = new FormData(form);
      const file = fd.get("file");

      if (!(file instanceof File) || file.size === 0) {
        setState({ ok: false, message: "Please upload your certificate file." });
        return;
      }
      if (file.size > MAX_SIZE) {
        setState({ ok: false, message: "File is too large (max 10 MB)." });
        return;
      }
      if (!ALLOWED.has(file.type)) {
        setState({ ok: false, message: "File type not allowed. Use PDF, PNG, JPG, or WEBP." });
        return;
      }
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid) {
        setState({ ok: false, message: "You must be logged in to upload a file." });
        return;
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "certificate";
      const storagePath = `${uid}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("certificates").upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) {
        setState({
          ok: false,
          message: `File upload failed: ${uploadError.message}. Apply the dashboard migration (storage bucket) and try again.`,
        });
        return;
      }
      const fileData = { fileName: safeName, filePath: storagePath, fileMime: file.type, fileSize: file.size };

      const issueDate = String(fd.get("issueDate") || "").trim();
      const { error } = await supabase.from("certificates").insert({
        user_id: profile.id,
        title: String(fd.get("title") || "").trim(),
        issuer: String(fd.get("issuer") || "").trim(),
        issue_date: issueDate ? new Date(issueDate).toISOString() : null,
        file_name: fileData?.fileName || "",
        file_path: fileData?.filePath || "",
        file_mime: fileData?.fileMime || "",
        file_size: fileData?.fileSize || 0,
      });

      setState(error ? { ok: false, message: `Could not save certificate: ${error.message}` } : { ok: true, message: "Certificate saved." });
      if (!error) {
        form.reset();
        load();
      }
    } catch (err) {
      setState({ ok: false, message: `Could not save certificate: ${err instanceof Error ? err.message : "Unexpected error"}` });
    } finally {
      setPending(false);
    }
  }

  async function viewFile(cert: CertificateRow) {
    if (!supabase || !cert.file_path) return;
    const { data, error } = await supabase.storage.from("certificates").createSignedUrl(cert.file_path, 60);
    if (error || !data?.signedUrl) {
      setState({ ok: false, message: "Could not open file. It may have been removed." });
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function deleteCertificate(cert: CertificateRow) {
    if (!supabase || !profile) return;
    const { error } = await supabase.from("certificates").delete().eq("id", cert.id).eq("user_id", profile.id);
    if (error) {
      setState({ ok: false, message: error.message });
      return;
    }
    if (cert.file_path) {
      await supabase.storage.from("certificates").remove([cert.file_path]);
    }
    setState({ ok: true, message: "Certificate deleted." });
    load();
  }

  if (loading) return <p className="text-muted">Loading certificates...</p>;

  return (
    <main className="py-2">
      <p className="section-kicker">Dashboard</p>
      <h1 className="font-display text-4xl font-bold text-white">Your certificates</h1>
      <p className="mt-3 leading-7 text-muted">
        Private certificate records for internships and courses. Files are stored privately and only you can open them.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <form onSubmit={createCertificate} aria-busy={pending} className="panel h-fit p-6 space-y-4" encType="multipart/form-data">
          <h2 className="font-display text-2xl font-bold text-white">Add a certificate</h2>
          <FormMessage state={state} />
          <Field label="Certificate title" name="title" required placeholder="e.g. Web Development Internship" />
          <Field label="Issuer / organization" name="issuer" placeholder="e.g. Coursera, Company name" />
          <Field label="Issue date" name="issueDate" type="date" />
          <div>
            <label className="label" htmlFor="file">Certificate file <span className="text-accent">*</span></label>
            <input
              id="file"
              name="file"
              type="file"
              required
              onInvalid={(e) => {
                e.preventDefault();
                setState({ ok: false, message: "Please upload your certificate file." });
              }}
              accept=".pdf,image/png,image/jpeg,image/webp"
              className="input file:mr-3 file:rounded-md file:border-0 file:bg-accent/15 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-accent"
            />
            <p className="field-hint">PDF, PNG, JPG, or WEBP. Max 10 MB. Stored privately in Supabase Storage.</p>
          </div>
          <button type="submit" disabled={pending} className="btn btn-primary">
            {pending ? (
              <>
                <span aria-hidden="true" className="soft-dial" />
                Adding Certificate...
              </>
            ) : (
              "Save certificate"
            )}
          </button>
        </form>

        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Your certificates</h2>
          <p className="mt-2 text-sm text-muted">{certificates.length} certificate{certificates.length === 1 ? "" : "s"} (private)</p>
          <div className="mt-5 space-y-4">
            {certificates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No certificates yet. Add your first certificate.</div>
            ) : (
              certificates.map((cert) => (
                <div key={cert.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-white">{cert.title}</p>
                      <p className="mt-1 text-sm text-muted">
                        {cert.issuer || "Issuer not set"}
                        {cert.issue_date ? ` · ${formatDate(cert.issue_date)}` : ""}
                      </p>
                      {cert.file_name && (
                        <p className="mt-2 text-xs text-muted">
                          File: <span className="text-[#dbe4f0]">{cert.file_name}</span>
                          {cert.file_size ? ` (${formatBytes(cert.file_size)})` : ""}
                        </p>
                      )}
                    </div>
                    <button type="button" className="btn btn-danger shrink-0 !py-1.5 text-sm" onClick={() => deleteCertificate(cert)}>Delete</button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {cert.file_path && (
                      <button type="button" className="text-sm text-accent hover:underline" onClick={() => viewFile(cert)}>
                        View / download file ↗
                      </button>
                    )}
                    <span className="text-xs text-muted">Added {formatDate(cert.created_at)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
