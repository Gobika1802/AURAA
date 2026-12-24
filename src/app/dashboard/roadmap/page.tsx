"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMyProfile } from "@/lib/use-profile";
import { DOMAIN_BRANCHES, getBranchesForDomain, getRoadmap } from "@/lib/roadmaps";
import { FormMessage, type ClientFormState } from "@/components/ui";

const DOMAINS = Object.keys(DOMAIN_BRANCHES);

function isValidSelection(domain: string, branch: string) {
  return Boolean(domain && branch && getBranchesForDomain(domain).includes(branch) && getRoadmap(domain, branch));
}

export default function RoadmapPage() {
  const { supabase, profile, setProfile, loading } = useMyProfile();
  const [domain, setDomain] = useState("");
  const [branch, setBranch] = useState("");
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });

  // Initialise selections from the saved profile once loaded. The saved
  // domain+branch on the user row is the persisted roadmap (its content is
  // derived from that pair), so show it again automatically on return/refresh.
  useEffect(() => {
    if (profile && !domain && !branch) {
      setDomain(profile.domain || "");
      setBranch(profile.domain_branch || "");
      if (isValidSelection(profile.domain, profile.domain_branch)) {
        setShowRoadmap(true);
      }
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

  // Save the current selection onto the signed-in user's own row. Updating
  // the existing row (never inserting) means no duplicate roadmap records.
  async function saveSelection(): Promise<boolean> {
    if (!supabase || !profile) return false;
    if (domain && !DOMAIN_BRANCHES[domain]) {
      setState({ ok: false, message: "Please select a valid domain from the list." });
      return false;
    }
    if (branch && branch !== "" && !branches.includes(branch)) {
      setState({ ok: false, message: "Please select a valid branch for the chosen domain." });
      return false;
    }
    const { error, data } = await supabase
      .from("users")
      .update({ domain, domain_branch: branch })
      .eq("id", profile.id)
      .select("*")
      .maybeSingle();
    if (error) {
      setState({ ok: false, message: `Could not save: ${error.message}` });
      return false;
    }
    if (data) setProfile(data);
    return true;
  }

  async function confirmSelection(e: FormEvent) {
    e.preventDefault();
    if (!(await saveSelection())) return;
    // A complete valid pair is a generated roadmap: show it right away.
    setShowRoadmap(isValidSelection(domain, branch));
    setState({
      ok: true,
      message: branch ? "Domain and branch saved." : domain ? "Domain saved. Now choose a branch." : "Selection cleared.",
    });
  }

  async function generateRoadmap() {
    if (!canShowRoadmap) return;
    if (!(await saveSelection())) return;
    setShowRoadmap(true);
    setState({ ok: true, message: "Roadmap generated and saved." });
  }

  if (loading) return <p className="text-muted">Loading roadmap...</p>;

  return (
    <main className="py-2">
      <p className="section-kicker">Dashboard</p>
      <h1 className="font-display text-4xl font-bold text-white">Roadmap</h1>
      <p className="mt-3 leading-7 text-muted">Choose your domain and branch to generate your roadmap. It is saved to your profile, so it will be here when you return.</p>

      <div className="mt-8 space-y-6">
        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Choose your domain</h2>
          <p className="mt-2 text-sm leading-7 text-muted">Select your domain and a branch inside it. Confirm to save your selection, or generate your roadmap — either way it stays saved for your next visit.</p>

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
                onClick={generateRoadmap}
              >
                Generate Roadmap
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
                <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
                  Follow the stages in order, from the basics to advanced. Each stage explains what you will learn and why it matters, then ends with a practice task and a clear next step.
                </p>
              </div>
              <span className="badge badge-accent">{roadmap.stages.length} stages</span>
            </div>

            <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Roadmap progression">
              {roadmap.stages.map((stage, index) => (
                <li key={stage.level}>
                  <div className={`h-1.5 rounded-full ${index === 0 ? "bg-accent" : "bg-line"}`} />
                  <p className={`mt-2 text-center text-xs font-semibold ${index === 0 ? "text-accent" : "text-muted"}`}>
                    {stage.level}
                  </p>
                </li>
              ))}
            </ol>

            <div className="mt-6 space-y-4">
              {roadmap.stages.map((stage, index) => (
                <div
                  key={stage.level}
                  className={`rounded-xl border bg-[#141c28] p-5 ${index === 0 ? "border-accent/30" : "border-line"}`}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold uppercase tracking-wide text-accent">{stage.level}</p>
                      <p className="font-display text-lg font-bold text-white">{stage.title}</p>
                    </div>
                    {index === 0 ? (
                      <span className="badge badge-accent">Start here</span>
                    ) : (
                      <span className="badge badge-muted">Stage {index + 1} of {roadmap.stages.length}</span>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-6 text-muted">{stage.summary}</p>

                  <p className="mt-4 text-xs font-bold uppercase tracking-wide text-[#dbe4f0]">Key topics</p>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {stage.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-2 text-sm text-[#dbe4f0]">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-accent">Why it matters</p>
                      <p className="mt-1.5 text-sm leading-6 text-muted">{stage.whyItMatters}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-accent">Practice</p>
                      <p className="mt-1.5 text-sm leading-6 text-muted">{stage.practice}</p>
                    </div>
                  </div>

                  <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
                    <span className="font-semibold text-accent">Next step:</span> {stage.nextStep}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
