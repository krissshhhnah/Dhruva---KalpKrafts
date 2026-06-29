"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { GitPullRequest, GitMerge, CheckCircle2, XCircle, Clock, Loader2, MessageSquare, AlertCircle } from "lucide-react";

interface PullRequest {
  id: string;
  number: number;
  title: string;
  branch: string;
  status: "open" | "merged" | "closed";
  createdAt: string;
  task?: { ticketId: string; title: string; priority: string };
  _count: { commits: number };
  reviews: { verdict: string }[];
}

export default function PullRequestsPage() {
  const [prs, setPrs] = useState<PullRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/git/pull-requests")
      .then((r) => r.json())
      .then(setPrs)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-brand text-2xl font-800 text-white mb-1">Pull Requests</h1>
          <p className="text-sm text-slate-400">Review and merge your code changes.</p>
        </div>
      </div>

      <div className="card-glow !p-0 overflow-hidden">
        <div className="flex items-center gap-4 px-4 py-3 border-b border-white/[0.06] bg-white/[0.02]">
          <div className="flex items-center gap-1.5 text-sm font-500 text-white">
            <GitPullRequest className="w-4 h-4 text-violet-400" />
            {prs.filter(p => p.status === "open").length} Open
          </div>
          <div className="flex items-center gap-1.5 text-sm font-500 text-slate-400">
            <CheckCircle2 className="w-4 h-4" />
            {prs.filter(p => p.status === "merged").length} Merged
          </div>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {prs.length === 0 ? (
            <div className="py-12 text-center">
              <GitPullRequest className="w-8 h-8 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">No pull requests found.</p>
            </div>
          ) : (
            prs.map((pr) => {
              const review = pr.reviews?.[0];
              const reviewVerdict = review?.verdict;
              const isApproved = reviewVerdict === "approved";
              const needsChanges = reviewVerdict === "changes-requested";

              return (
                <Link
                  key={pr.id}
                  href={`/dashboard/pulls/${pr.id}`}
                  className="flex items-start gap-3 p-4 hover:bg-white/[0.03] transition-colors group"
                >
                  <div className="mt-1">
                    {pr.status === "merged" ? (
                      <GitMerge className="w-5 h-5 text-violet-500" />
                    ) : pr.status === "closed" ? (
                      <XCircle className="w-5 h-5 text-red-500" />
                    ) : (
                      <GitPullRequest className="w-5 h-5 text-green-500" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-600 text-sm group-hover:text-blue-400 transition-colors">
                        {pr.title}
                      </span>
                      {pr.task && (
                        <span className="badge badge-gray text-[10px]">{pr.task.ticketId}</span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>#{pr.number} opened {new Date(pr.createdAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span className="font-code text-slate-400">{pr.branch}</span>
                      <span>•</span>
                      <span>{pr._count.commits} commits</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {reviewVerdict ? (
                      isApproved ? (
                        <div className="flex items-center gap-1.5 text-xs text-green-400 bg-green-500/10 px-2 py-1 rounded-md border border-green-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                        </div>
                      ) : needsChanges ? (
                        <div className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-500/10 px-2 py-1 rounded-md border border-amber-500/20">
                          <AlertCircle className="w-3.5 h-3.5" /> Changes Requested
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-slate-300 bg-white/5 px-2 py-1 rounded-md border border-white/10">
                          <MessageSquare className="w-3.5 h-3.5" /> Commented
                        </div>
                      )
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-white/5 px-2 py-1 rounded-md border border-white/10">
                        <Clock className="w-3.5 h-3.5" /> Pending Review
                      </div>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
