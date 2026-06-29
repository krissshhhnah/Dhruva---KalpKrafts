"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Save, GitCommit, GitPullRequest, ChevronLeft, ChevronRight,
  Loader2, CheckCircle2, AlertCircle, Layers, Sparkles
} from "lucide-react";
import { FileExplorer } from "./components/FileExplorer";
import { EditorTabs } from "./components/EditorTabs";
import { AIAssistant } from "./components/AIAssistant";

// Lazy-load Monaco to keep initial bundle small
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-[#060d1f]">
      <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
    </div>
  ),
});

// ─── Types ────────────────────────────────────────────────────────────────────
interface ProjectFile {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
}

interface Task {
  id: string;
  ticketId: string;
  title: string;
  description: string;
  type: string;
  priority: string;
  status: string;
  storyPoints: number;
}

interface Project {
  id: string;
  name: string;
  description: string;
  files: ProjectFile[];
  sprints: { tasks: Task[] }[];
}

// ─── Commit modal ─────────────────────────────────────────────────────────────
function CommitModal({
  file, onCommit, onClose,
}: {
  file: ProjectFile;
  onCommit: (msg: string, branch: string) => Promise<void>;
  onClose: () => void;
}) {
  const [msg, setMsg] = useState("");
  const [branch, setBranch] = useState(`feature/${file.name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]/gi, "-").toLowerCase()}`);
  const [committing, setCommitting] = useState(false);

  const submit = async () => {
    if (!msg.trim()) return;
    setCommitting(true);
    await onCommit(msg, branch);
    setCommitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-[#0a1628] border border-white/[0.1] rounded-2xl p-6 shadow-2xl"
      >
        <h3 className="font-600 text-white mb-4 flex items-center gap-2">
          <GitCommit className="w-4 h-4 text-blue-400" />
          Commit Changes
        </h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-slate-500 block mb-1">Branch</label>
            <input
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="input text-sm font-code"
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Commit message</label>
            <textarea
              rows={3}
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="feat: implement JWT refresh token rotation"
              className="input text-sm resize-none"
            />
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="btn btn-ghost flex-1">Cancel</button>
          <button onClick={submit} disabled={!msg.trim() || committing} className="btn btn-primary flex-1">
            {committing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><GitCommit className="w-4 h-4" />Commit</>}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── PR Modal ─────────────────────────────────────────────────────────────────
function PRModal({
  branch, taskId, onOpen, onClose,
}: {
  branch: string;
  taskId: string | null;
  onOpen: (title: string, desc: string) => Promise<string | null>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(`feat: changes from ${branch}`);
  const [desc, setDesc] = useState("## Summary\n\nWhat does this PR do?\n\n## Testing\n\n- [ ] Unit tests pass\n- [ ] Manual testing done");
  const [opening, setOpening] = useState(false);

  const submit = async () => {
    setOpening(true);
    const prId = await onOpen(title, desc);
    setOpening(false);
    if (prId) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg bg-[#0a1628] border border-white/[0.1] rounded-2xl p-6 shadow-2xl"
      >
        <h3 className="font-600 text-white mb-4 flex items-center gap-2">
          <GitPullRequest className="w-4 h-4 text-violet-400" />
          Open Pull Request
        </h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-slate-500 block mb-1">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="input text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Description</label>
            <textarea rows={6} value={desc} onChange={(e) => setDesc(e.target.value)} className="input text-sm resize-none font-code text-xs" />
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="btn btn-ghost flex-1">Cancel</button>
          <button onClick={submit} disabled={!title.trim() || opening} className="btn btn-primary flex-1">
            {opening ? <Loader2 className="w-4 h-4 animate-spin" /> : <><GitPullRequest className="w-4 h-4" />Open PR</>}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type, onDone }: { message: string; type: "success" | "error"; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-500 shadow-xl ${
        type === "success"
          ? "bg-green-500/10 border-green-500/30 text-green-300"
          : "bg-red-500/10 border-red-500/30 text-red-300"
      }`}
    >
      {type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
      {message}
    </motion.div>
  );
}

// ─── IDE Wrapper ──────────────────────────────────────────────────────────────
function IDEInner() {
  const searchParams = useSearchParams();
  const taskIdParam = searchParams.get("taskId");

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [openTabs, setOpenTabs] = useState<ProjectFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [dirtyFiles, setDirtyFiles] = useState<Set<string>>(new Set());
  const [editorContent, setEditorContent] = useState<Record<string, string>>({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [assistantOpen, setAssistantOpen] = useState(true);
  const [showCommit, setShowCommit] = useState(false);
  const [showPR, setShowPR] = useState(false);
  const [lastBranch, setLastBranch] = useState("main");
  const [lastPrId, setLastPrId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch("/api/workspace/project")
      .then((r) => r.json())
      .then((d) => {
        setProject(d);
        if (d?.files?.length) {
          const first = d.files[0];
          setOpenTabs([first]);
          setActiveFileId(first.id);
          setEditorContent({ [first.id]: first.content });
        }
      })
      .finally(() => setLoading(false));

    fetch("/api/git/pull-requests")
      .then((r) => r.json())
      .then((prs) => {
        const myPr = prs.find((pr: any) => pr.taskId === taskIdParam && pr.status === "open");
        if (myPr) setLastPrId(myPr.id);
      })
      .catch(console.error);
  }, [taskIdParam]);

  const activeFile = openTabs.find((f) => f.id === activeFileId) ?? null;
  const activeTask = project?.sprints?.[0]?.tasks.find((t: any) => t.id === taskIdParam) ?? project?.sprints?.[0]?.tasks[0] ?? null;

  const openFile = (file: ProjectFile) => {
    if (!openTabs.find((t) => t.id === file.id)) {
      setOpenTabs((prev) => [...prev, file]);
    }
    setActiveFileId(file.id);
    if (!editorContent[file.id]) {
      setEditorContent((prev) => ({ ...prev, [file.id]: file.content }));
    }
  };

  const closeTab = (id: string) => {
    const idx = openTabs.findIndex((t) => t.id === id);
    const newTabs = openTabs.filter((t) => t.id !== id);
    setOpenTabs(newTabs);
    if (activeFileId === id) {
      setActiveFileId(newTabs[Math.max(0, idx - 1)]?.id ?? null);
    }
  };

  const handleEditorChange = useCallback((value: string | undefined) => {
    if (!activeFileId || value === undefined) return;
    setEditorContent((prev) => ({ ...prev, [activeFileId]: value }));
    setDirtyFiles((prev) => new Set([...prev, activeFileId]));

    // Auto-save after 1.5s of no typing
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await fetch(`/api/workspace/files/${activeFileId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: value }),
      });
      setDirtyFiles((prev) => { const s = new Set(prev); s.delete(activeFileId); return s; });
    }, 1500);
  }, [activeFileId]);

  const handleCommit = async (message: string, branch: string) => {
    try {
      const res = await fetch("/api/git/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          branch,
          fileId: activeFileId,
          content: editorContent[activeFileId ?? ""] ?? "",
        }),
      });
      if (res.ok) {
        setLastBranch(branch);
        setShowCommit(false);
        setToast({ message: `Committed to ${branch}`, type: "success" });
      }
    } catch (e) { console.error(e); }
  };

  const handleOpenPR = async (title: string, description: string): Promise<string | null> => {
    try {
      const res = await fetch("/api/git/pull-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          branch: lastBranch,
          taskId: activeTask?.id ?? null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setLastPrId(data.id);
        setToast({ message: "Pull request opened!", type: "success" });
        return data.id;
      }
    } catch (e) { console.error(e); }
    return null;
  };

  const handleClosePR = async () => {
    if (!lastPrId) return;
    try {
      const res = await fetch(`/api/git/pull-requests/${lastPrId}`, { method: "DELETE" });
      if (res.ok) {
        setLastPrId(null);
        setToast({ message: "Pull request closed", type: "success" });
      } else {
        setToast({ message: "Failed to close PR", type: "error" });
      }
    } catch (e) {
      console.error(e);
      setToast({ message: "Error closing PR", type: "error" });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-7rem)]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  const monacoLang = activeFile?.language === "prisma" ? "sql" : (activeFile?.language ?? "typescript");

  return (
    <div
      className="flex rounded-2xl overflow-hidden border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
      style={{ height: "calc(100vh - 7rem)", background: "var(--bg-surface)" }}
    >
      {/* File Explorer */}
      {sidebarOpen && (
        <div className="w-52 shrink-0 border-r border-white/[0.05] flex flex-col bg-white/[0.01]">
          <FileExplorer
            files={project?.files ?? []}
            activeFileId={activeFileId}
            onSelect={openFile}
          />
        </div>
      )}

      {/* Main editor area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#040812]">
        {/* Toolbar */}
        <div className="h-12 border-b border-white/[0.05] flex items-center gap-2 px-4 shrink-0 bg-[#060d1f]/90 backdrop-blur-md">
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="btn btn-ghost p-1.5 btn-sm"
            title="Toggle file explorer"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>

          <div className="flex-1" />

          {/* Branch indicator */}
          <div className="badge badge-blue font-code text-[10px]">
            {lastBranch}
          </div>

          {/* Save */}
          <button
            onClick={async () => {
              if (!activeFileId) return;
              await fetch("/api/workspace/files", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fileId: activeFileId, content: editorContent[activeFileId] ?? "" }),
              });
              setDirtyFiles((prev) => { const s = new Set(prev); s.delete(activeFileId); return s; });
              setToast({ message: "Saved", type: "success" });
            }}
            className="btn btn-ghost btn-sm gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>

          {/* Commit */}
          <button
            onClick={() => activeFile && setShowCommit(true)}
            disabled={!activeFile}
            className="btn btn-secondary btn-sm gap-1.5"
          >
            <GitCommit className="w-3.5 h-3.5" />
            Commit
          </button>

          {/* PR Buttons */}
          {lastPrId ? (
            <button
              onClick={handleClosePR}
              className="btn bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 border-red-500/20 btn-sm gap-1.5"
            >
              <GitPullRequest className="w-3.5 h-3.5" />
              Close PR
            </button>
          ) : (
            <button
              onClick={() => setShowPR(true)}
              className="btn btn-primary btn-sm gap-1.5"
            >
              <GitPullRequest className="w-3.5 h-3.5" />
              Open PR
            </button>
          )}

          <button
            onClick={() => setAssistantOpen((o) => !o)}
            className={`btn btn-sm p-1.5 ${assistantOpen ? "btn-primary" : "btn-ghost"}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Tabs + Editor */}
        <EditorTabs
          tabs={openTabs.map((f) => ({ id: f.id, name: f.name, language: f.language, isDirty: dirtyFiles.has(f.id) }))}
          activeId={activeFileId}
          onSelect={setActiveFileId}
          onClose={closeTab}
        />

        {activeFile ? (
          <div className="flex-1 min-h-0">
            <MonacoEditor
              height="100%"
              language={monacoLang}
              value={editorContent[activeFileId ?? ""] ?? activeFile.content}
              onChange={handleEditorChange}
              theme="vs-dark"
              options={{
                fontSize: 13,
                fontFamily: "'JetBrains Mono', 'Cascadia Code', monospace",
                fontLigatures: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: "on",
                renderLineHighlight: "line",
                padding: { top: 12, bottom: 12 },
                smoothScrolling: true,
                cursorSmoothCaretAnimation: "on",
                tabSize: 2,
                automaticLayout: true,
              }}
            />
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
              <div className="w-[400px] h-[400px] bg-blue-500/20 blur-[100px] rounded-full mix-blend-screen" />
            </div>
            <div className="text-center relative z-10">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(255,255,255,0.02)]">
                📄
              </div>
              <p className="text-slate-400 font-500 text-sm tracking-wide">Select a file from the explorer to begin editing</p>
            </div>
          </div>
        )}
      </div>

      {/* AI Assistant Panel */}
      {assistantOpen && (
        <div className="w-[320px] shrink-0 border-l border-white/[0.05] flex flex-col bg-white/[0.01]">
          <AIAssistant
            taskTitle={activeTask?.title ?? "Current task"}
            taskDescription={activeTask?.description ?? ""}
            language={activeFile?.language ?? "typescript"}
            fileContent={editorContent[activeFileId ?? ""] ?? activeFile?.content ?? ""}
          />
        </div>
      )}

      {/* Modals */}
      {showCommit && activeFile && (
        <CommitModal file={activeFile} onCommit={handleCommit} onClose={() => setShowCommit(false)} />
      )}
      {showPR && (
        <PRModal
          branch={lastBranch}
          taskId={activeTask?.id ?? null}
          onOpen={handleOpenPR}
          onClose={() => setShowPR(false)}
        />
      )}

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-[calc(100vh-7rem)]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    }>
      <IDEInner />
    </Suspense>
  );
}
