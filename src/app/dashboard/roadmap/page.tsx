"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMyProfile } from "@/lib/use-profile";
import {
  DOMAIN_BRANCHES,
  applyTopicToggle,
  getBranchesForDomain,
  getRoadmap,
  normalizeRoadmapProgress,
} from "@/lib/roadmaps";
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
  const [savingProgress, setSavingProgress] = useState(false);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });

  // Topic completion is owned by this page (seeded once per user from the
  // saved profile) so selection saves / profile refetches can never wipe
  // ticks. progressRef is the synchronous source of truth for toggle
  // payloads; DB writes run through a serialized queue (saveQueueRef).
  const [completedByRoadmap, setCompletedByRoadmap] = useState<Record<string, string[]>>({});
  const progressRef = useRef<Record<string, string[]>>({});
  const lastSavedRef = useRef<Record<string, string[]>>({});
  const seededForRef = useRef<string | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const saveFailedRef = useRef(false);
  const pendingSavesRef = useRef(0);

  useEffect(() => {
    if (profile && seededForRef.current !== profile.id) {
      seededForRef.current = profile.id;
      const normalized = normalizeRoadmapProgress(profile.roadmap_progress);
      progressRef.current = normalized;
      lastSavedRef.current = normalized;
      setCompletedByRoadmap(normalized);
    }
  }, [profile]);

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

  // Completed topic IDs for the currently displayed roadmap, from page-owned
  // state seeded from roadmap_progress["<domain>|<branch>"] on the user row.
  const roadmapKey = roadmap ? `${roadmap.domain}|${roadmap.branch}` : "";
  const allTopicIds = useMemo(
    () => (roadmap ? roadmap.stages.flatMap((stage) => stage.topics.map((topic) => topic.id)) : []),
    [roadmap],
  );
  const completedKeys = useMemo(() => {
    const valid = new Set(allTopicIds);
    return new Set((completedByRoadmap[roadmapKey] ?? []).filter((key) => valid.has(key)));
  }, [completedByRoadmap, roadmapKey, allTopicIds]);
  const totalTopics = allTopicIds.length;
  const completedCount = completedKeys.size;
  const progressPercent = totalTopics ? Math.round((completedCount / totalTopics) * 100) : 0;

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

  function toggleTopic(topicId: string) {
    if (!supabase || !profile || !roadmap) return;
    const client = supabase;
    const userId = profile.id;
    const key = roadmapKey;

    // Compute from the synchronous ref (never a stale render closure), apply
    // to state immediately so the tick/progress update at once, then enqueue
    // the write. Writes run sequentially, each carrying the full progress
    // map snapshot for its toggle, so rapid clicks can neither be dropped
    // nor overwrite each other.
    const nextProgress = applyTopicToggle(progressRef.current, key, topicId);
    progressRef.current = nextProgress;
    setCompletedByRoadmap(nextProgress);
    setSavingProgress(true);
    pendingSavesRef.current += 1;

    saveQueueRef.current = saveQueueRef.current
      .then(async () => {
        if (saveFailedRef.current) return;
        const { error } = await client
          .from("users")
          .update({ roadmap_progress: nextProgress })
          .eq("id", userId);
        if (error) {
          saveFailedRef.current = true;
          setState({ ok: false, message: `Could not save progress: ${error.message}` });
        } else {
          lastSavedRef.current = nextProgress;
        }
      })
      .finally(() => {
        pendingSavesRef.current -= 1;
        if (pendingSavesRef.current <= 0) {
          pendingSavesRef.current = 0;
          setSavingProgress(false);
          if (saveFailedRef.current) {
            // Roll everything back to the last acknowledged snapshot.
            saveFailedRef.current = false;
            progressRef.current = lastSavedRef.current;
            setCompletedByRoadmap(lastSavedRef.current);
          }
        }
      });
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
          <section className="panel p-6" aria-busy={savingProgress}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="section-kicker">Your roadmap</p>
                <h3 className="font-display text-2xl font-bold text-white">
                  {roadmap.domain} — {roadmap.branch}
                </h3>
                <p className="mt-2 text-sm text-muted">
                  {roadmap.stages.length} stages · {totalTopics} topics · Tick each topic as you complete it.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-[#dbe4f0]">Your progress</span>
                <span className="text-muted">
                  {completedCount} of {totalTopics} topics · {progressPercent}%
                </span>
              </div>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Roadmap progress"
              >
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <ol className="mt-2">
              {roadmap.stages.map((stage, index) => {
                const doneInStage = stage.topics.filter((topic) => completedKeys.has(topic.id)).length;
                const stageComplete = doneInStage === stage.topics.length;
                const stagePercent = stage.topics.length ? Math.round((doneInStage / stage.topics.length) * 100) : 0;
                const isLast = index === roadmap.stages.length - 1;
                return (
                  <li key={stage.level} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span
                        className={`mt-5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          stageComplete
                            ? "bg-[rgba(16,185,129,0.15)] text-[#6ee7b7]"
                            : "bg-accent/15 text-accent"
                        }`}
                      >
                        {index + 1}
                      </span>
                      {!isLast && <span className="mt-1 w-px flex-1 bg-line" aria-hidden="true" />}
                    </div>

                    <div className="min-w-0 flex-1 py-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wide text-accent">
                            Stage {index + 1} of {roadmap.stages.length}
                          </p>
                          <h4 className="font-display text-lg font-bold text-white">{stage.level}</h4>
                          <p className="text-sm text-muted">{stage.title}</p>
                        </div>
                        <div className="pt-1 text-right">
                          <p className={`text-xs ${stageComplete ? "font-semibold text-[#6ee7b7]" : "text-muted"}`}>
                            {stageComplete ? "Complete" : `${doneInStage} / ${stage.topics.length} done`}
                          </p>
                          <div className="mt-1.5 h-1 w-20 rounded-full bg-line" aria-hidden="true">
                            <div
                              className={`h-full rounded-full transition-[width] duration-300 ease-out ${
                                stageComplete ? "bg-success" : "bg-accent"
                              }`}
                              style={{ width: `${stagePercent}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <ul className="mt-3 space-y-1">
                        {stage.topics.map((topic) => {
                          const done = completedKeys.has(topic.id);
                          return (
                            <li
                              key={topic.id}
                              className="flex items-start gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.03]"
                            >
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={done}
                                aria-label={`${done ? "Mark incomplete" : "Mark complete"}: ${topic.label}`}
                                onClick={() => toggleTopic(topic.id)}
                                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ${
                                  done
                                    ? "border-[rgba(16,185,129,0.5)] bg-[rgba(16,185,129,0.15)] text-[#6ee7b7]"
                                    : "border-line-strong bg-white/[0.02] text-transparent hover:border-accent"
                                }`}
                              >
                                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                  <path
                                    d="M2.5 6.5L4.8 8.8L9.5 3.5"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </button>
                              <span className={`text-sm leading-6 ${done ? "text-muted line-through" : "text-[#dbe4f0]"}`}>
                                {topic.label}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}
