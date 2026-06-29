"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Bot, User, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  taskTitle: string;
  taskDescription: string;
  language: string;
  fileContent: string;
}

export function AIAssistant({ taskTitle, taskDescription, language, fileContent }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Hey! I'm your AI pair programmer for this task. I can help you with **${taskTitle}**.\n\nWhat would you like to tackle first?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    try {
      const res = await fetch("/api/workspace/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg,
          taskTitle,
          taskDescription,
          language,
          fileContent: fileContent.slice(0, 1500),
        }),
      });

      if (res.ok) {
        const { reply } = await res.json();
        setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/[0.05] flex items-center gap-2 shrink-0">
        <div className="w-6 h-6 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
          <Sparkles className="w-3.5 h-3.5 text-violet-400" />
        </div>
        <div>
          <div className="text-xs font-600 text-white">AI Pair Programmer</div>
          <div className="text-[10px] text-slate-600 truncate max-w-[140px]">{taskTitle}</div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div
                className={`w-6 h-6 rounded-lg shrink-0 flex items-center justify-center mt-0.5 ${
                  msg.role === "assistant"
                    ? "bg-violet-500/20 border border-violet-500/25"
                    : "bg-blue-500/20 border border-blue-500/25"
                }`}
              >
                {msg.role === "assistant"
                  ? <Bot className="w-3.5 h-3.5 text-violet-400" />
                  : <User className="w-3.5 h-3.5 text-blue-400" />
                }
              </div>
              <div
                className={`max-w-[85%] text-xs leading-relaxed px-3 py-2 rounded-xl whitespace-pre-wrap ${
                  msg.role === "assistant"
                    ? "bg-white/[0.04] border border-white/[0.07] text-slate-300"
                    : "bg-blue-500/10 border border-blue-500/20 text-blue-200"
                }`}
              >
                {msg.content}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {loading && (
          <div className="flex gap-2 items-center">
            <div className="w-6 h-6 rounded-lg bg-violet-500/20 border border-violet-500/25 flex items-center justify-center">
              <Bot className="w-3.5 h-3.5 text-violet-400" />
            </div>
            <div className="flex gap-1 px-3 py-2">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-violet-500"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-white/[0.05] shrink-0">
        <div className="flex gap-2">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Ask anything…"
            className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 resize-none focus:outline-none focus:border-violet-500/40 transition-colors"
            style={{ minHeight: "36px", maxHeight: "80px" }}
          />
          <button
            onClick={send}
            disabled={!input.trim() || loading}
            className="btn btn-primary p-2 shrink-0 disabled:opacity-40"
            style={{ background: "rgba(139,92,246,0.8)" }}
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
