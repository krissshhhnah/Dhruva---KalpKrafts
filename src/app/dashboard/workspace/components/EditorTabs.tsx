"use client";

import { X, FileCode2 } from "lucide-react";

interface Tab {
  id: string;
  name: string;
  language: string;
  isDirty: boolean;
}

const LANG_COLORS: Record<string, string> = {
  typescript: "#3b82f6",
  javascript: "#f59e0b",
  json:       "#10b981",
  css:        "#8b5cf6",
  prisma:     "#06b6d4",
};

export function EditorTabs({
  tabs, activeId, onSelect, onClose,
}: {
  tabs: Tab[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
}) {
  if (tabs.length === 0) {
    return (
      <div className="h-9 border-b border-white/[0.06] flex items-center px-4">
        <span className="text-xs text-slate-700">No file open</span>
      </div>
    );
  }

  return (
    <div className="flex h-9 border-b border-white/[0.06] overflow-x-auto scrollbar-none">
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            className={`flex items-center gap-2 px-3 h-full text-xs whitespace-nowrap border-r border-white/[0.05] transition-all shrink-0 ${
              isActive
                ? "bg-[#0d1a2e] text-white border-t-2 border-t-blue-500"
                : "text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]"
            }`}
            style={{ borderTopColor: isActive ? (LANG_COLORS[tab.language] ?? "#3b82f6") : "transparent" }}
          >
            <FileCode2
              className="w-3 h-3 shrink-0"
              style={{ color: LANG_COLORS[tab.language] ?? "#94a3b8" }}
            />
            <span className="font-code">{tab.name}</span>
            {tab.isDirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
            <span
              onClick={(e) => { e.stopPropagation(); onClose(tab.id); }}
              className="ml-1 opacity-0 hover:opacity-100 group-hover:opacity-60 hover:!opacity-100 rounded p-0.5 hover:bg-white/[0.1] transition-all"
            >
              <X className="w-2.5 h-2.5" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
