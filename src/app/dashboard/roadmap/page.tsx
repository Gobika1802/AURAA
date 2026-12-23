"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMyProfile } from "@/lib/use-profile";
import { DOMAIN_BRANCHES, getBranchesForDomain, getRoadmap } from "@/lib/roadmaps";
import { FormMessage, type ClientFormState } from "@/components/ui";

const DOMAINS = Object.keys(DOMAIN_BRANCHES);

export default function RoadmapPage() {
  const { supabase, profile, setProfile, loading } = useMyProfile();
  const [domain, setDomain] = useState("");
  const [branch, setBranch] = useState("");
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });

  // Initialise selections from the saved profile once loaded.
  useEffect(() => {
    if (profile && !domain && !branch) {
      setDomain(profile.domain || "");
      setBranch(profile.domain_branch || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const branches = useMemo(() => getBranchesForDomain(domain), [domain]);
  const roadmap = useMemo(() => getRoadmap(domain, branch), [domain, branch]);
  const canShowRoadmap = Boolean(domain && branch && roadmap);

  function onDomainChange(value: string) {
    setDomain(value);
    setBranch("");
    setShowRoadmap(false);
  }

  function onBranchChange(value: string) {
    setBranch(value);
    setShowRoadmap(false);
  }

  async function confirmSelection(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !profile) return;
    if (domain && !DOMAIN_BRANCHES[domain]) {
      setState({ ok: false, message: "Please select a valid domain from the list." });
      return;
    }
    if (branch && branch !== "" && !branches.includes(branch)) {
      setState({ ok: false, message: "Please select a valid branch for the chosen domain." });
      return;
    }
    const { error, data } = await supabase
      .from("users")
      .update({ domain, domain_branch: branch })
      .eq("id", profile.id)
      .select("*")
      .maybeSingle();
    if (error) {
      setState({ ok: false, message: `Could not save: ${error.message}` });
      return;
    }
    if (data) setProfile(data);
    setState({
      ok: true,
      message: branch ? "Domain and branch saved." : domain ? "Domain saved. Now choose a branch." : "Selection cleared.",
    });
  }

  if (loading) return <p className="text-muted">Loading roadmap...</p>;

  return (
    <main className="py-2">
      <p className="section-kicker">Dashboard</p>
      <h1 className="font-display text-4xl font-bold text-white">Roadmap</h1>
      <p className="mt-3 leading-7 text-muted">Choose your domain and branch, confirm, then open your roadmap from the basics.</p>

      <div className="mt-8 space-y-6">
        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Choose your domain</h2>
          <p className="mt-2 text-sm leading-7 text-muted">Select your domain and a branch inside it, then confirm to save.</p>

          <form onSubmit={confirmSelection} className="mt-5 space-y-4">
            <FormMessage state={state} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="domain">Your domain</label>
                <select id="domain" name="domain" className="input" value={domain} onChange={(e) => onDomainChange(e.target.value)}>
                  <option value="">Select a domain...</option>
                  {DOMAINS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="domainBranch">Branch in selected domain</label>
                <select id="domainBranch" name="domainBranch" className="input" value={branch} onChange={(e) => onBranchChange(e.target.value)} disabled={!domain}>
                  <option value="">{domain ? "Select a branch..." : "Select domain first"}</option>
                  {branches.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="submit" className="btn btn-primary">Confirm selection</button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!canShowRoadmap}
                onClick={() => setShowRoadmap(true)}
              >
                Roadmap
              </button>
            </div>
          </form>

          {(profile?.domain || profile?.domain_branch) && (
            <p className="mt-4 text-sm text-muted">
              Saved: <span className="font-semibold text-white">{profile.domain || "—"}</span>
              {profile.domain_branch ? <span className="font-semibold text-white"> / {profile.domain_branch}</span> : null}
            </p>
          )}
        </section>

        {showRoadmap && roadmap && (
          <section className="panel p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="section-kicker">Your roadmap</p>
                <h3 className="font-display text-2xl font-bold text-white">
                  {roadmap.domain} — {roadmap.branch}
                </h3>
                <p className="mt-2 text-sm text-muted">Complete roadmap from the basics to advanced.</p>
              </div>
              <span className="badge badge-accent">{roadmap.stages.length} stages</span>
            </div>

            <div className="mt-6 space-y-4">
              {roadmap.stages.map((stage, index) => (
                <div key={stage.level} className="rounded-xl border border-line bg-[#141c28] p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-accent">{stage.level}</p>
                      <p className="font-display text-lg font-bold text-white">{stage.title}</p>
                    </div>
                  </div>
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {stage.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-2 text-sm text-[#dbe4f0]">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
