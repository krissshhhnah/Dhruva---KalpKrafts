"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Loader2, CheckCircle2, XCircle, Clock, GitCommit, ArrowRight, Play, Terminal, Zap } from "lucide-react";

interface PipelineStage {
  name: string;
  status: "success" | "failed" | "pending";
}

interface Deployment {
  id: string;
  version: string;
  status: "success" | "failed";
  pipeline: string;
  logs: string;
  createdAt: string;
  deployedAt: string | null;
}

export default function PipelinePage() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDeployment, setSelectedDeployment] = useState<Deployment | null>(null);

  useEffect(() => {
    fetch("/api/pipeline/run")
      .then((r) => r.json())
      .then((data) => {
        setDeployments(data);
        if (data.length > 0) setSelectedDeployment(data[0]);
      })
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
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-brand text-2xl font-800 text-white mb-1">CI/CD Pipeline</h1>
          <p className="text-sm text-slate-400">Monitor your automated builds and deployments.</p>
        </div>
      </div>

      {deployments.length === 0 ? (
        <div className="card text-center py-16">
          <Zap className="w-10 h-10 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-600 text-white mb-1">No Deployments Yet</h3>
          <p className="text-slate-400 text-sm">Merge a pull request to trigger the pipeline.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-6">
          {/* History List */}
          <div className="card !p-0 overflow-hidden h-[calc(100vh-12rem)] flex flex-col">
            <div className="px-4 py-3 border-b border-white/[0.06] bg-white/[0.02]">
              <span className="text-sm font-600 text-white">History</span>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
              {deployments.map(dep => (
                <button
                  key={dep.id}
                  onClick={() => setSelectedDeployment(dep)}
                  className={`w-full text-left p-4 hover:bg-white/[0.03] transition-colors flex items-start gap-3 ${selectedDeployment?.id === dep.id ? 'bg-white/[0.04]' : ''}`}
                >
                  <div className="mt-1">
                    {dep.status === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-600 text-white">{dep.version}</span>
                      <span className="badge badge-gray text-[10px]">{new Date(dep.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {dep.status === "success" ? "Deployed successfully" : "Pipeline failed"}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Details Panel */}
          {selectedDeployment && (
            <div className="col-span-2 space-y-6">
              <div className="card">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-600 text-white flex items-center gap-2">
                      Deployment {selectedDeployment.version}
                      <span className={`badge ${selectedDeployment.status === "success" ? "badge-green" : "badge-red"}`}>
                        {selectedDeployment.status.toUpperCase()}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Started {new Date(selectedDeployment.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                {/* Stages visualization */}
                <div className="flex items-center justify-between px-8 py-6 bg-white/[0.02] border border-white/[0.05] rounded-xl mb-6">
                  {JSON.parse(selectedDeployment.pipeline).map((stage: PipelineStage, idx: number, arr: any[]) => (
                    <div key={idx} className="flex items-center flex-1 last:flex-none">
                      <div className="flex flex-col items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                          stage.status === 'success' ? 'bg-green-500/20 border-green-500 text-green-400' :
                          stage.status === 'failed' ? 'bg-red-500/20 border-red-500 text-red-400' :
                          'bg-slate-800 border-slate-600 text-slate-500'
                        }`}>
                          {stage.status === 'success' ? <CheckCircle2 className="w-4 h-4" /> :
                           stage.status === 'failed' ? <XCircle className="w-4 h-4" /> :
                           <Clock className="w-4 h-4" />}
                        </div>
                        <span className={`text-[10px] font-700 uppercase tracking-wider ${
                          stage.status === 'success' ? 'text-green-400' :
                          stage.status === 'failed' ? 'text-red-400' :
                          'text-slate-500'
                        }`}>
                          {stage.name}
                        </span>
                      </div>
                      {idx < arr.length - 1 && (
                        <div className={`h-0.5 flex-1 mx-4 ${
                          stage.status === 'success' ? 'bg-green-500' : 'bg-slate-700'
                        }`} />
                      )}
                    </div>
                  ))}
                </div>

                {/* Logs */}
                <div>
                  <h3 className="text-sm font-600 text-white mb-2 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-slate-400" />
                    Pipeline Logs
                  </h3>
                  <div className="terminal-block overflow-y-auto max-h-64">
                    {JSON.parse(selectedDeployment.logs).map((log: string, i: number) => (
                      <div key={i} className={`mb-1 ${
                        log.includes('[ERROR]') ? 'text-red-400' : 
                        log.includes('[SUCCESS]') ? 'text-green-400' : 
                        'text-slate-300'
                      }`}>
                        {log}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
