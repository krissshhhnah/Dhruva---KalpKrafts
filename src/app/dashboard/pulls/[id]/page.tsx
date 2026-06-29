"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { GitPullRequest, Loader2, CheckCircle2, AlertCircle, Bot, Zap, PlayCircle, ShieldAlert, GitCommit, FileCode2, GitMerge, Trash2 } from "lucide-react";

interface PRDetail {
  id: string;
  number: number;
  title: string;
  description: string;
  branch: string;
  status: string;
  createdAt: string;
  task?: { ticketId: string; title: string };
  commits: { id: string; message: string; diff: string }[];
  reviews: { id: string; verdict: string; body: string; lineComments: string; reviewerName: string }[];
}

export default function PRDetailPage() {
  const params = useParams();
  const [pr, setPr] = useState<PRDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestingReview, setRequestingReview] = useState(false);
  const [runningQA, setRunningQA] = useState(false);
  const [qaResults, setQaResults] = useState<any>(null);
  const [merging, setMerging] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const loadPR = () => {
    fetch(`/api/git/pull-requests/${params.id}`)
      .then(r => r.json())
      .then(setPr)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadPR(); }, [params.id]);

  const requestReview = async () => {
    setRequestingReview(true);
    try {
      await fetch("/api/code-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pullRequestId: params.id }),
      });
      loadPR();
    } catch (e) {
      console.error(e);
    } finally {
      setRequestingReview(false);
    }
  };

  const runQA = async () => {
    setRunningQA(true);
    try {
      const res = await fetch("/api/qa/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pullRequestId: params.id }),
      });
      const data = await res.json();
      setQaResults(data);
    } catch (e) {
      console.error(e);
    } finally {
      setRunningQA(false);
    }
  };

  const merge = async () => {
    setMerging(true);
    try {
      // Create pipeline run which handles merging behind scenes for simulation
      await fetch("/api/pipeline/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pullRequestId: params.id }),
      });
      window.location.href = "/dashboard/pipeline";
    } catch (e) {
      console.error(e);
      setMerging(false);
    }
  };

  const deletePR = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/git/pull-requests/${params.id}`, { method: "DELETE" });
      if (res.ok) {
        window.location.href = "/dashboard/pulls";
      } else {
        alert("Failed to delete PR.");
        setDeleting(false);
        setShowDeleteModal(false);
      }
    } catch (e) {
      console.error(e);
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  if (!pr) return <div>PR not found</div>;

  const latestReview = pr.reviews[pr.reviews.length - 1];
  const isApproved = latestReview?.verdict === "approved";
  const lineComments = latestReview ? JSON.parse(latestReview.lineComments || "[]") : [];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="font-brand text-2xl font-800 text-white">
              {pr.title}
            </h1>
            <span className="text-2xl font-800 text-slate-500">#{pr.number}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <div className={`badge ${pr.status === "open" ? "badge-green" : "badge-violet"} flex items-center gap-1.5`}>
              <GitPullRequest className="w-3.5 h-3.5" />
              {pr.status.toUpperCase()}
            </div>
            <span className="text-slate-400">
              User wants to merge {pr.commits.length} commit(s) into <code className="text-blue-400 bg-blue-500/10 px-1 rounded">main</code> from <code className="text-slate-300 bg-white/10 px-1 rounded">{pr.branch}</code>
            </span>
          </div>
        </div>
        <button
          onClick={() => setShowDeleteModal(true)}
          className="btn bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
        >
          <Trash2 className="w-4 h-4" />
          Delete PR
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="col-span-2 space-y-6">
          {/* PR Description */}
          <div className="card">
            <h3 className="text-sm font-600 text-white mb-2">Description</h3>
            <div className="text-sm text-slate-300 whitespace-pre-wrap font-code bg-white/[0.02] p-4 rounded-xl border border-white/[0.05]">
              {pr.description}
            </div>
          </div>

          {/* Commits & Diff Preview */}
          <div className="card !p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.05] bg-white/[0.02] flex items-center gap-2">
              <GitCommit className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-600 text-white">Commits</span>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {pr.commits.map(c => {
                const diffData = JSON.parse(c.diff);
                return (
                  <div key={c.id} className="p-4">
                    <div className="text-sm font-code text-white mb-2">{c.message}</div>
                    <div className="flex gap-4">
                      {diffData.files?.map((f: any) => (
                        <div key={f.path} className="flex items-center gap-2 text-xs text-slate-400">
                          <FileCode2 className="w-3.5 h-3.5" />
                          <span>{f.path}</span>
                          <span className="text-green-400">+{f.additions}</span>
                          <span className="text-red-400">-{f.deletions}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review Thread */}
          {pr.reviews.map(review => {
            const comments = JSON.parse(review.lineComments || "[]");
            return (
              <div key={review.id} className="card relative overflow-hidden">
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${review.verdict === 'approved' ? 'bg-green-500' : review.verdict === 'changes-requested' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-violet-400" />
                  </div>
                  <div>
                    <div className="text-sm font-600 text-white">{review.reviewerName}</div>
                    <div className="text-xs text-slate-500">Left a review</div>
                  </div>
                  <div className="flex-1" />
                  <div className={`badge ${review.verdict === 'approved' ? 'badge-green' : review.verdict === 'changes-requested' ? 'badge-amber' : 'badge-blue'}`}>
                    {review.verdict === 'approved' ? 'Approved' : review.verdict === 'changes-requested' ? 'Changes Requested' : 'Commented'}
                  </div>
                </div>
                <p className="text-sm text-slate-300 mb-4">{review.body}</p>

                {comments.length > 0 && (
                  <div className="space-y-2 mt-4 pt-4 border-t border-white/[0.05]">
                    <h4 className="text-xs font-600 text-slate-400 mb-3 uppercase tracking-wider">Line Comments</h4>
                    {comments.map((c: any, i: number) => (
                      <div key={i} className="bg-white/[0.02] border border-white/[0.05] rounded-lg p-3 text-sm">
                        <div className="flex items-center gap-2 mb-1 text-xs font-code text-slate-500">
                          <span className="bg-white/[0.05] px-1.5 rounded">Line {c.line}</span>
                          <span className={c.type === 'issue' ? 'text-amber-400' : c.type === 'praise' ? 'text-green-400' : 'text-blue-400'}>
                            {c.type.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-slate-300">{c.comment}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card space-y-4">
            <h3 className="text-sm font-600 text-white">Reviewers</h3>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <div className="w-6 h-6 rounded-full bg-violet-500/20 flex items-center justify-center">
                  <Bot className="w-3 h-3 text-violet-400" />
                </div>
                Senior Engineer AI
              </div>
              {latestReview ? (
                isApproved ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <AlertCircle className="w-4 h-4 text-amber-500" />
              ) : (
                <span className="text-xs text-slate-500">Pending</span>
              )}
            </div>
            
            <button 
              onClick={requestReview}
              disabled={requestingReview}
              className="btn btn-secondary w-full justify-center"
            >
              {requestingReview ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Bot className="w-4 h-4"/> Request Review</>}
            </button>
          </div>

          <div className="card space-y-4">
            <h3 className="text-sm font-600 text-white">QA Automation</h3>
            
            {!qaResults ? (
              <button 
                onClick={runQA}
                disabled={runningQA}
                className="btn btn-secondary w-full justify-center"
              >
                {runningQA ? <Loader2 className="w-4 h-4 animate-spin" /> : <><PlayCircle className="w-4 h-4"/> Run Test Suite</>}
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-slate-400">Results</span>
                  <span className="text-white font-600">
                    {qaResults.tests.filter((t:any) => t.status === "pass").length} / {qaResults.tests.length} Passed
                  </span>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {qaResults.tests.map((t: any, i: number) => (
                    <div key={i} className={`p-2 rounded border text-xs ${t.status === 'pass' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                      <div className="font-600 mb-0.5 flex items-center gap-1.5">
                        {t.status === 'pass' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                        {t.name}
                      </div>
                      {t.status === 'fail' && <div className="text-[10px] text-red-300 mt-1 opacity-80">{t.errorMessage}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card border-green-500/30 bg-green-500/5">
            <button 
              onClick={merge}
              disabled={merging || !isApproved || pr.status !== "open"}
              className="btn btn-primary w-full justify-center !bg-green-600 hover:!bg-green-500 disabled:!opacity-50 disabled:!bg-slate-700"
            >
              {merging ? <Loader2 className="w-4 h-4 animate-spin" /> : <><GitMerge className="w-4 h-4"/> Merge & Deploy</>}
            </button>
            {!isApproved && <p className="text-xs text-center text-slate-500 mt-2">Requires approval to merge</p>}
          </div>

        </div>
      </div>
      
      {/* Custom Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#111] border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl"
          >
            <div className="flex items-center gap-3 text-red-400 mb-4">
              <ShieldAlert className="w-6 h-6" />
              <h2 className="text-lg font-700 text-white">Delete Pull Request?</h2>
            </div>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              Are you absolutely sure you want to delete <strong className="text-white">#{pr.number}: {pr.title}</strong>? 
              This action cannot be undone, and the associated task will be moved back to the sprint board.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button 
                onClick={deletePR}
                disabled={deleting}
                className="btn bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Yes, Delete PR
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
