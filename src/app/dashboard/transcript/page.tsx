"use client";

import { useState, useEffect } from "react";
import { Loader2, Zap, FileText, Globe, GitPullRequest, Activity, LayoutDashboard, Copy, CheckCircle2, ShieldAlert } from "lucide-react";
import Link from "next/link";

interface TranscriptData {
  transcript: {
    prsmerged: number;
    incidentsSolved: number;
    featuresDelivered: number;
    bugsFixed: number;
    codeQualityScore: number;
    architectureRating: number;
    leadershipScore: number;
    promotionLevel: string;
    publicSlug: string | null;
    isPublic: boolean;
  };
  user: {
    name: string;
    profile?: { currentRole: string };
    company?: { name: string };
  };
}

export default function TranscriptPage() {
  const [data, setData] = useState<TranscriptData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/assessment/transcript")
      .then(r => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const togglePublic = async () => {
    if (!data) return;
    setToggling(true);
    try {
      const res = await fetch("/api/assessment/transcript", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: !data.transcript.isPublic }),
      });
      const newTranscript = await res.json();
      setData({ ...data, transcript: newTranscript });
    } catch (e) {
      console.error(e);
    } finally {
      setToggling(false);
    }
  };

  const copyLink = () => {
    if (!data?.transcript.publicSlug) return;
    navigator.clipboard.writeText(`${window.location.origin}/u/${data.transcript.publicSlug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  if (!data) return <div className="text-white text-center py-20">Error loading transcript.</div>;

  const t = data.transcript;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-brand text-2xl font-800 text-white mb-2 flex items-center gap-2">
            <FileText className="w-6 h-6 text-violet-400" />
            Engineering Transcript
          </h1>
          <p className="text-sm text-slate-400">A verifiable record of your engineering competency.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="card !p-0 overflow-hidden border-violet-500/20">
            {/* Resume Header */}
            <div className="bg-gradient-to-br from-violet-600/20 to-blue-600/20 p-8 border-b border-white/[0.05]">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-2xl font-700 text-white shadow-lg shadow-violet-500/20">
                  {data.user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-2xl font-700 text-white mb-1">{data.user.name}</h2>
                  <div className="text-sm text-violet-300 font-500">{data.user.profile?.currentRole || "Software Engineer"}</div>
                </div>
              </div>
            </div>

            {/* Resume Body */}
            <div className="p-8 space-y-8">
              <div>
                <h3 className="text-sm font-600 text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Experience Simulation</h3>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded bg-blue-500/10 flex items-center justify-center shrink-0">
                      <LayoutDashboard className="w-4 h-4 text-blue-400" />
                    </div>
                    <div>
                      <h4 className="text-white font-600">{data.user.profile?.currentRole || "Engineer"} at {data.user.company?.name || "Startup"}</h4>
                      <div className="text-xs text-slate-400 mb-2">Simulated Tech Environment</div>
                      <ul className="text-sm text-slate-300 space-y-1 list-disc list-inside marker:text-slate-600">
                        <li>Merged {t.prsmerged} pull requests undergoing automated architectural review.</li>
                        <li>Resolved {t.incidentsSolved} production incidents under simulated load conditions.</li>
                        <li>Delivered {t.featuresDelivered} features and fixed {t.bugsFixed} critical bugs.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-600 text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Verified Competency Scores</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/[0.02] p-4 rounded-xl border border-white/[0.05]">
                    <div className="text-xs text-slate-400 mb-1">Code Quality</div>
                    <div className="text-2xl font-700 text-green-400">{(t.codeQualityScore || 0).toFixed(1)} <span className="text-sm text-slate-500">/ 10</span></div>
                  </div>
                  <div className="bg-white/[0.02] p-4 rounded-xl border border-white/[0.05]">
                    <div className="text-xs text-slate-400 mb-1">Architecture Level</div>
                    <div className="text-2xl font-700 text-blue-400">{t.architectureRating}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="card bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
            <h3 className="text-sm font-600 text-white mb-4 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-400" /> Public Profile
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Generate a public URL to share your transcript with recruiters, proving your capability in a realistic engineering environment.
            </p>
            
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.05] border border-white/[0.05] mb-4">
              <span className="text-sm text-white font-500">Make Public</span>
              <button 
                onClick={togglePublic}
                disabled={toggling}
                className={`w-10 h-5 rounded-full relative transition-colors ${t.isPublic ? 'bg-green-500' : 'bg-slate-600'}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${t.isPublic ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>

            {t.isPublic && t.publicSlug && (
              <div className="space-y-2">
                <div className="text-xs font-600 text-slate-500 uppercase tracking-widest">Your Link</div>
                <div className="flex gap-2">
                  <input 
                    readOnly 
                    value={`${window.location.origin}/u/${t.publicSlug}`} 
                    className="input text-xs flex-1 bg-black/40 border-slate-700 text-slate-300"
                  />
                  <button onClick={copyLink} className="btn btn-secondary p-2 shrink-0">
                    {copied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex gap-2 pt-2">
                  <Link href={`/u/${t.publicSlug}`} target="_blank" className="btn btn-primary w-full justify-center btn-sm text-xs">
                    View Public Page
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="text-sm font-600 text-white mb-3">Snapshot Metrics</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <GitPullRequest className="w-4 h-4 text-slate-500" /> PRs Merged
                </div>
                <div className="font-600 text-white font-code">{t.prsmerged}</div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <Activity className="w-4 h-4 text-slate-500" /> Incidents Solved
                </div>
                <div className="font-600 text-white font-code">{t.incidentsSolved}</div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <ShieldAlert className="w-4 h-4 text-slate-500" /> Bugs Fixed
                </div>
                <div className="font-600 text-white font-code">{t.bugsFixed}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
