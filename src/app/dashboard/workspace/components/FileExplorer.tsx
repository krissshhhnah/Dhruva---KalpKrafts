"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, FileCode2, FileJson, FolderOpen, Folder } from "lucide-react";

interface FileNode {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
}

interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  children: TreeNode[];
  file?: FileNode;
}

const LANG_ICONS: Record<string, { icon: typeof FileCode2; color: string }> = {
  typescript: { icon: FileCode2, color: "#3b82f6" },
  javascript: { icon: FileCode2, color: "#f59e0b" },
  json:       { icon: FileJson,  color: "#10b981" },
  css:        { icon: FileCode2, color: "#8b5cf6" },
  prisma:     { icon: FileCode2, color: "#06b6d4" },
};

function buildTree(files: FileNode[]): TreeNode[] {
  const root: TreeNode[] = [];

  files.forEach((file) => {
    const parts = file.path.split("/");
    let nodes = root;

    parts.forEach((part, i) => {
      const isLast = i === parts.length - 1;
      let node = nodes.find((n) => n.name === part);
      if (!node) {
        node = {
          name: part,
          path: parts.slice(0, i + 1).join("/"),
          isDir: !isLast,
          children: [],
          file: isLast ? file : undefined,
        };
        nodes.push(node);
      }
      nodes = node.children;
    });
  });

  return root;
}

function TreeItem({
  node, depth, activeFileId, onSelect,
}: {
  node: TreeNode;
  depth: number;
  activeFileId: string | null;
  onSelect: (file: FileNode) => void;
}) {
  const [open, setOpen] = useState(depth < 2);
  const isActive = node.file?.id === activeFileId;
  const langConf = node.file ? (LANG_ICONS[node.file.language] ?? LANG_ICONS.typescript) : null;
  const Icon = langConf?.icon ?? FileCode2;

  return (
    <div>
      <button
        onClick={() => node.isDir ? setOpen((o) => !o) : node.file && onSelect(node.file)}
        className={`w-full text-left flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] transition-all ${
          isActive
            ? "bg-blue-500/15 text-blue-300"
            : "text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]"
        }`}
        style={{ paddingLeft: `${8 + depth * 12}px` }}
      >
        {node.isDir ? (
          <>
            {open ? <ChevronDown className="w-3 h-3 shrink-0" /> : <ChevronRight className="w-3 h-3 shrink-0" />}
            {open ? <FolderOpen className="w-3.5 h-3.5 shrink-0 text-amber-400" /> : <Folder className="w-3.5 h-3.5 shrink-0 text-amber-400" />}
          </>
        ) : (
          <>
            <span className="w-3 h-3 shrink-0" />
            <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: langConf?.color ?? "#94a3b8" }} />
          </>
        )}
        <span className="truncate font-code">{node.name}</span>
      </button>
      {node.isDir && open && node.children.map((child) => (
        <TreeItem key={child.path} node={child} depth={depth + 1} activeFileId={activeFileId} onSelect={onSelect} />
      ))}
    </div>
  );
}

export function FileExplorer({
  files, activeFileId, onSelect,
}: {
  files: FileNode[];
  activeFileId: string | null;
  onSelect: (file: FileNode) => void;
}) {
  const tree = buildTree(files);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-white/[0.05]">
        <div className="text-[10px] font-700 text-slate-600 uppercase tracking-widest">Explorer</div>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {tree.map((node) => (
          <TreeItem key={node.path} node={node} depth={0} activeFileId={activeFileId} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}
