"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap, Plus, RefreshCw, Clock, AlertCircle, ChevronRight,
  Bug, Code2, Shield, Wrench, ExternalLink, Loader2,
  CheckCircle2, Circle, ArrowRight, GitBranch
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Task {
  id: string;
  ticketId: string;
  title: string;
  description: string;
  type: "feature" | "bug" | "tech-debt" | "security";
  priority: "critical" | "high" | "medium" | "low";
  status: "todo" | "in-progress" | "review" | "done";
  storyPoints: number;
  assigneeId?: string | null;
  assignee?: any;
  aiAssigneeId?: string | null;
  aiAssignee?: any;
}

interface Sprint {
  id: string;
  number: number;
  goal: string;
  startDate: string;
  endDate: string;
  status: string;
  tasks: Task[];
}

// ─── Config maps ─────────────────────────────────────────────────────────────
const COLUMNS: { id: Task["status"]; label: string; color: string }[] = [
  { id: "todo",        label: "Todo",        color: "slate" },
  { id: "in-progress", label: "In Progress", color: "blue"  },
  { id: "review",      label: "In Review",   color: "violet"},
  { id: "done",        label: "Done",        color: "green" },
];

const PRIORITY_CONFIG = {
  critical: { label: "Critical", cls: "badge-red"    },
  high:     { label: "High",     cls: "badge-amber"  },
  medium:   { label: "Med",      cls: "badge-blue"   },
  low:      { label: "Low",      cls: "badge-gray"   },
};

const TYPE_CONFIG = {
  feature:    { icon: <Code2  className="w-3 h-3" />, color: "59,130,246"  },
  bug:        { icon: <Bug    className="w-3 h-3" />, color: "239,68,68"   },
  "tech-debt":{ icon: <Wrench className="w-3 h-3" />, color: "245,158,11" },
  security:   { icon: <Shield className="w-3 h-3" />, color: "139,92,246"  },
};

const COL_COLORS: Record<string, string> = {
  slate: "100,116,139", blue: "59,130,246", violet: "139,92,246", green: "16,185,129"
};

// ─── Task Card ────────────────────────────────────────────────────────────────
function TaskCard({ task, onStatusChange }: { task: Task; onStatusChange: (id: string, status: Task["status"]) => void }) {
  const [moving, setMoving] = useState(false);
  const typeConf = TYPE_CONFIG[task.type];
  const priConf  = PRIORITY_CONFIG[task.priority];
  const colIdx   = COLUMNS.findIndex((c) => c.id === task.status);

  const moveForward = async () => {
    if (colIdx >= COLUMNS.length - 1) return;
    setMoving(true);
    await onStatusChange(task.id, COLUMNS[colIdx + 1].id);
    setMoving(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group bg-white/[0.015] border border-white/[0.04] rounded-xl p-3.5 hover:border-white/[0.12] hover:bg-white/[0.03] transition-all cursor-default hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:-translate-y-0.5"
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
            style={{ background: `rgba(${typeConf.color},0.15)`, color: `rgb(${typeConf.color})` }}
          >
            {typeConf.icon}
          </div>
          <span className="text-[10px] font-700 text-slate-600 font-code">{task.ticketId}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`badge ${priConf.cls} text-[10px]`}>{priConf.label}</span>
          <div
            className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-700"
            style={{ background: "rgba(255,255,255,0.06)", color: "#94a3b8" }}
            title={`${task.storyPoints} story points`}
          >
            {task.storyPoints}
          </div>
        </div>
      </div>

      {/* Title */}
      <p className="text-[13px] font-500 text-slate-200 leading-snug mb-3 line-clamp-2">
        {task.title}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {task.assigneeId ? (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <div className="w-4 h-4 rounded-full bg-blue-500/20 flex items-center justify-center text-[9px] font-bold">
                {task.assignee?.name?.charAt(0) || "U"}
              </div>
              <span className="text-[10px] font-600">You</span>
            </div>
          ) : task.aiAssigneeId ? (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/5 border border-white/10 text-slate-400">
              <div className="w-4 h-4 rounded-full bg-white/10 flex items-center justify-center text-[10px]">
                {task.aiAssignee?.avatar || "🤖"}
              </div>
              <span className="text-[10px] font-500">{task.aiAssignee?.name?.split(' ')[0] || "AI"}</span>
            </div>
          ) : (
            <div className="text-[10px] text-slate-500 italic">Unassigned</div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {task.assigneeId && task.status !== "done" && (
            <Link
              href={`/dashboard/workspace?taskId=${task.id}`}
              className="text-[11px] text-slate-500 hover:text-blue-400 flex items-center gap-1 transition-colors"
            >
              <Code2 className="w-3 h-3" /> Work
            </Link>
          )}
          {task.assigneeId && task.status !== "done" && task.status !== "review" && (
            <button
              onClick={moveForward}
              disabled={moving}
              className="opacity-0 group-hover:opacity-100 flex items-center gap-1 text-[11px] text-slate-500 hover:text-white transition-all"
            >
              {moving ? <Loader2 className="w-3 h-3 animate-spin" /> : (
                <ArrowRight className="w-3 h-3" />
              )}
            </button>
          )}
          {task.status === "done" && (
            <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Kanban Column ────────────────────────────────────────────────────────────
function KanbanColumn({
  column, tasks, onStatusChange,
}: {
  column: typeof COLUMNS[0];
  tasks: Task[];
  onStatusChange: (id: string, status: Task["status"]) => void;
}) {
  const rgb = COL_COLORS[column.color];
  const totalPoints = tasks.reduce((s, t) => s + t.storyPoints, 0);

  return (
    <div className="flex flex-col min-h-0">
      {/* Column header */}
      <div
        className="flex items-center justify-between px-3 py-2.5 rounded-xl mb-3 border backdrop-blur-sm"
        style={{
          background: `rgba(${rgb},0.05)`,
          borderColor: `rgba(${rgb},0.15)`,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.05)`
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-700" style={{ color: `rgb(${rgb})` }}>
            {column.label}
          </span>
          <span
            className="text-[10px] font-700 px-1.5 py-0.5 rounded-md"
            style={{ background: `rgba(${rgb},0.15)`, color: `rgb(${rgb})` }}
          >
            {tasks.length}
          </span>
        </div>
        <span className="text-[10px] text-slate-600">{totalPoints} pts</span>
      </div>

      {/* Cards */}
      <div className="flex flex-col gap-2 flex-1 overflow-y-auto pr-1">
        <AnimatePresence mode="popLayout">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onStatusChange={onStatusChange} />
          ))}
        </AnimatePresence>
        {tasks.length === 0 && (
          <div className="flex items-center justify-center h-16 rounded-xl border border-dashed border-white/[0.05] text-slate-700 text-xs">
            Empty
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function SprintPage() {
  const [sprint, setSprint] = useState<Sprint | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadSprint = useCallback(async () => {
    try {
      const res = await fetch("/api/sprint");
      if (res.ok) {
        const data = await res.json();
        setSprint(data);
        if (!data) {
          generateSprint();
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadSprint(); }, [loadSprint]);

  const generateSprint = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/sprint/generate", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setSprint(data);
      }
    } catch (e) { console.error(e); }
    finally { setGenerating(false); }
  };

  const handleStatusChange = useCallback(async (taskId: string, newStatus: string) => {
    if (!sprint) return;

    // Optimistic update
    setSprint({
      ...sprint,
      tasks: sprint.tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus as any } : t)),
    });

    try {
      const res = await fetch(`/api/sprint/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("API error");
    } catch (e) {
      // Revert on error
      loadSprint();
    }
  }, [sprint, loadSprint]);

  // Teammate Simulation Loop
  useEffect(() => {
    if (!sprint || generating) return;

    const interval = setInterval(() => {
      // Find all tasks assigned to AI that aren't done
      const aiTasks = sprint.tasks.filter(t => t.aiAssigneeId && t.status !== "done");
      if (aiTasks.length === 0) return;

      // Pick a random task
      const randomTask = aiTasks[Math.floor(Math.random() * aiTasks.length)];
      
      // Determine next status
      const statuses: Array<"todo" | "in-progress" | "review" | "done"> = ["todo", "in-progress", "review", "done"];
      const currentIndex = statuses.indexOf(randomTask.status);
      if (currentIndex === -1 || currentIndex === statuses.length - 1) return;
      
      const nextStatus = statuses[currentIndex + 1];
      
      // Notify
      const aiName = randomTask.aiAssignee?.name?.split(' ')[0] || "An AI teammate";
      const statusLabels = { "todo": "To Do", "in-progress": "In Progress", "review": "In Review", "done": "Done" };
      toast.info(`${aiName} moved '${randomTask.title.substring(0, 20)}...' to ${statusLabels[nextStatus]}`);

      // Optimistic update & API call
      handleStatusChange(randomTask.id, nextStatus);
    }, 45000); // 45 seconds

    return () => clearInterval(interval);
  }, [sprint, generating, handleStatusChange]);

  // Sprint stats
  const daysLeft = sprint ? Math.max(0, Math.ceil(
    (new Date(sprint.endDate).getTime() - Date.now()) / 86400000
  )) : 0;
  const totalPts = sprint?.tasks.reduce((s, t) => s + t.storyPoints, 0) ?? 0;
  const donePts  = sprint?.tasks.filter((t) => t.status === "done").reduce((s, t) => s + t.storyPoints, 0) ?? 0;
  const progress = totalPts > 0 ? Math.round((donePts / totalPts) * 100) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  if (!sprint && generating) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-16 h-16 relative">
          <div className="absolute inset-0 border-t-2 border-l-2 border-blue-500 rounded-full animate-spin"></div>
          <div className="absolute inset-2 border-r-2 border-b-2 border-violet-500 rounded-full animate-spin animation-delay-150"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <Bot className="w-6 h-6 text-slate-400" />
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-lg font-700 text-white mb-1">Planning Sprint...</h2>
          <p className="text-sm text-slate-400 max-w-md text-center">
            The Product Manager is currently analyzing the backlog and assigning tickets to the team based on their skills.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-brand text-xl font-800 text-white mb-1">Sprint Board</h1>
          {sprint && (
            <p className="text-sm text-slate-500">
              Sprint {sprint.number} ·{" "}
              <span className="text-slate-300">{sprint.goal}</span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {sprint && (
            <>
              {progress === 100 && (
                <button
                  onClick={generateSprint}
                  disabled={generating}
                  className="btn btn-primary btn-sm"
                >
                  {generating ? (
                    <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Planning Next...</>
                  ) : (
                    <><Zap className="w-3.5 h-3.5" /> Complete Sprint</>
                  )}
                </button>
              )}
              <button onClick={loadSprint} className="btn btn-ghost btn-sm">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sprint meta bar */}
      {sprint && (
        <div className="card-glow flex flex-col md:flex-row md:items-center gap-6 py-4 px-6">
          <div className="flex gap-8">
            <div className="text-center">
            <div className="text-lg font-800 text-white">{sprint.tasks.length}</div>
            <div className="text-[10px] text-slate-600 uppercase tracking-wide">Tasks</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-800 text-white">{totalPts}</div>
            <div className="text-[10px] text-slate-600 uppercase tracking-wide">Points</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-800 text-amber-400">{daysLeft}</div>
            <div className="text-[10px] text-slate-600 uppercase tracking-wide">Days Left</div>
          </div>
          </div>
          <div className="flex-1 mt-4 md:mt-0">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] text-slate-500">Sprint Progress</span>
              <span className="text-[11px] font-600 text-blue-400">{progress}%</span>
            </div>
            <div className="skill-bar-track bg-white/[0.03]">
              <div
                className="skill-bar-fill bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <Link href="/dashboard/pulls" className="btn btn-ghost btn-sm whitespace-nowrap">
            <GitBranch className="w-3.5 h-3.5" />
            Pull Requests
          </Link>
        </div>
      )}



      {/* Kanban board */}
      {sprint && (
        <div className="grid grid-cols-4 gap-4" style={{ minHeight: "calc(100vh - 280px)" }}>
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.id}
              column={col}
              tasks={sprint.tasks.filter((t) => t.status === col.id)}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}
