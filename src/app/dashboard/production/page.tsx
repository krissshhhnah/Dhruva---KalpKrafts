"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, AlertTriangle, ShieldAlert, CheckCircle2, Zap, RefreshCw, Loader2, Database, Globe, Server, Code2 } from "lucide-react";

interface Incident {
  id: string;
  title: string;
  type: string;
  severity: "P1" | "P2" | "P3";
  status: "active" | "investigating" | "resolved";
  description: string;
  createdAt: string;
}

const SERVICES = [
  { name: "API Gateway", icon: Globe, latency: "45ms", uptime: "99.99%" },
  { name: "Auth Service", icon: ShieldAlert, latency: "85ms", uptime: "99.95%" },
  { name: "Database", icon: Database, latency: "12ms", uptime: "99.99%" },
  { name: "Background Workers", icon: Server, latency: "---", uptime: "98.50%" },
];

export default function ProductionPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const loadIncidents = useCallback(() => {
    fetch("/api/incidents")
      .then(r => r.json())
      .then(setIncidents)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadIncidents(); }, [loadIncidents]);

  const generateIncident = async () => {
    setGenerating(true);
    try {
      await fetch("/api/incidents", { method: "POST" });
      loadIncidents();
    } catch (e) {
      console.error(e);
    } finally {
      setGenerating(false);
    }
  };

  const resolveIncident = async (id: string) => {
    setResolvingId(id);
    try {
      await fetch(`/api/incidents/${id}/resolve`, { method: "POST" });
      loadIncidents();
    } catch (e) {
      console.error(e);
    } finally {
      setResolvingId(null);
    }
  };

  const activeIncidents = incidents.filter(i => i.status !== "resolved");
  const resolvedIncidents = incidents.filter(i => i.status === "resolved");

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
          <h1 className="font-brand text-2xl font-800 text-white mb-1 flex items-center gap-2">
            <Activity className="w-6 h-6 text-blue-400" />
            Production Env
          </h1>
          <p className="text-sm text-slate-400">Monitor service health and resolve incidents.</p>
        </div>
        <button onClick={generateIncident} disabled={generating} className="btn btn-secondary btn-sm gap-2">
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 text-amber-400" />}
          Trigger Chaos (Simulate Incident)
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {SERVICES.map((s, i) => (
          <div key={i} className={`card !p-4 border ${activeIncidents.length > 0 && i === 3 ? 'border-red-500/30 bg-red-500/5' : 'border-white/[0.06]'}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <s.icon className={`w-4 h-4 ${activeIncidents.length > 0 && i === 3 ? 'text-red-400' : 'text-slate-400'}`} />
                <span className="text-sm font-600 text-white">{s.name}</span>
              </div>
              <span className={`status-dot ${activeIncidents.length > 0 && i === 3 ? 'status-incident' : 'status-online'}`} />
            </div>
            <div className="flex justify-between text-xs">
              <div>
                <div className="text-slate-500 mb-0.5">Latency</div>
                <div className={`font-code ${activeIncidents.length > 0 && i === 3 ? 'text-red-400 font-700' : 'text-slate-300'}`}>
                  {activeIncidents.length > 0 && i === 3 ? "ERR" : s.latency}
                </div>
              </div>
              <div className="text-right">
                <div className="text-slate-500 mb-0.5">Uptime</div>
                <div className="font-code text-slate-300">{s.uptime}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-600 text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              Active Incidents
            </h2>
            <span className="badge badge-gray">{activeIncidents.length} Active</span>
          </div>

          <div className="space-y-4">
            <AnimatePresence>
              {activeIncidents.map(inc => (
                <motion.div
                  key={inc.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`card border ${inc.severity === 'P1' ? 'border-red-500/40 bg-red-500/10' : 'border-amber-500/40 bg-amber-500/5'}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`badge ${inc.severity === 'P1' ? 'badge-red' : 'badge-amber'} !px-1.5`}>{inc.severity}</span>
                        <h3 className={`text-base font-600 ${inc.severity === 'P1' ? 'text-red-100' : 'text-amber-100'}`}>{inc.title}</h3>
                      </div>
                      <p className="text-xs text-slate-400">Started {new Date(inc.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-300 mb-5">{inc.description}</p>
                  
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => resolveIncident(inc.id)}
                      disabled={resolvingId === inc.id}
                      className="btn btn-primary btn-sm !bg-green-600 hover:!bg-green-500 border-none"
                    >
                      {resolvingId === inc.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-4 h-4" /> Resolve Incident</>}
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {activeIncidents.length === 0 && (
              <div className="card text-center py-12 border-dashed">
                <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-3" />
                <h3 className="text-white font-600">All Systems Operational</h3>
                <p className="text-sm text-slate-400">No active incidents reported.</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-lg font-600 text-white mb-4">Resolved History</h2>
          <div className="space-y-3">
            {resolvedIncidents.map(inc => (
              <div key={inc.id} className="card !p-3">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                  <span className="text-sm font-600 text-slate-300 truncate">{inc.title}</span>
                </div>
                <div className="text-xs text-slate-500 flex justify-between">
                  <span>{new Date(inc.createdAt).toLocaleDateString()}</span>
                  <span className="badge badge-gray !text-[9px] !px-1">{inc.severity}</span>
                </div>
              </div>
            ))}
            {resolvedIncidents.length === 0 && (
              <div className="text-sm text-slate-500 text-center py-4">No resolved incidents yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
