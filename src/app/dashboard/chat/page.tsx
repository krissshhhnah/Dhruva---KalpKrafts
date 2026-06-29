"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Hash, Send, Loader2, MessageSquare, AtSign } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface AIEmployee {
  id: string;
  name: string;
  role: string;
  isOnline: boolean;
}

interface Chat {
  id: string;
  name: string;
  type: "channel" | "dm";
  employeeId?: string;
}

interface Message {
  id: string;
  content: string;
  senderType: "user" | "ai";
  createdAt: string;
  aiEmployee?: { name: string; role: string } | null;
}

// ─── Color map for employee roles ─────────────────────────────────────────────
const roleColors: Record<string, string> = {
  "Engineering Manager": "59,130,246",
  "Senior Engineer": "139,92,246",
  "Product Manager": "16,185,129",
  "QA Engineer": "6,182,212",
  "DevOps Engineer": "245,158,11",
  "Security Engineer": "239,68,68",
  HR: "236,72,153",
  Recruiter: "168,85,247",
  CEO: "251,191,36",
};

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ─── Message Bubble ───────────────────────────────────────────────────────────
function MessageBubble({ message, userName }: { message: Message; userName: string }) {
  const isUser = message.senderType === "user";
  const rgb = message.aiEmployee ? (roleColors[message.aiEmployee.role] ?? "99,102,241") : "59,130,246";
  const name = isUser ? userName : (message.aiEmployee?.name ?? "AI");
  const initials = getInitials(name);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-3 group"
    >
      <div
        className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs font-700 text-white mt-0.5"
        style={{
          background: `linear-gradient(135deg, rgba(${rgb},0.5), rgba(${rgb},0.2))`,
          border: `1px solid rgba(${rgb},0.35)`,
        }}
      >
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-sm font-600" style={{ color: `rgb(${rgb})` }}>
            {name}
          </span>
          {!isUser && message.aiEmployee && (
            <span className="text-[10px] text-slate-600">{message.aiEmployee.role}</span>
          )}
          <span className="text-[10px] text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
            {formatTime(message.createdAt)}
          </span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{message.content}</p>
      </div>
    </motion.div>
  );
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────
function TypingIndicator({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center shrink-0">
        <span className="text-xs">✦</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-slate-500">{name} is typing</span>
        <div className="flex gap-0.5">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-1 h-1 rounded-full bg-slate-600"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ChatPage() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [employees, setEmployees] = useState<AIEmployee[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const userName = "You"; // TODO: get from session

  // Load chats and employees on mount
  useEffect(() => {
    async function loadData() {
      try {
        const [chatsRes, empRes] = await Promise.all([
          fetch("/api/chat/channels"),
          fetch("/api/company/employees"),
        ]);
        if (chatsRes.ok) {
          const data = await chatsRes.json();
          setChats(data);
          if (data.length > 0) setActiveChatId(data[0].id);
        }
        if (empRes.ok) {
          const data = await empRes.json();
          setEmployees(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Load messages when chat changes
  useEffect(() => {
    if (!activeChatId) return;
    async function loadMessages() {
      const res = await fetch(`/api/chat/messages?chatId=${activeChatId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    }
    loadMessages();
  }, [activeChatId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const activeChat = chats.find((c) => c.id === activeChatId);

  const getResponder = useCallback((msgContent: string): AIEmployee | null => {
    if (!activeChat) return null;
    if (activeChat.type === "dm" && activeChat.employeeId) {
      return employees.find((e) => e.id === activeChat.employeeId) ?? null;
    }
    
    // Check for @mentions
    const mentionMatch = msgContent.match(/@(\w+)/);
    if (mentionMatch) {
      const name = mentionMatch[1].toLowerCase();
      const tagged = employees.find(e => e.name.toLowerCase().includes(name) || e.role.toLowerCase().includes(name));
      if (tagged) return tagged;
    }

    // For channels: pick a random online employee to respond
    const online = employees.filter((e) => e.isOnline);
    return online.length > 0 ? online[Math.floor(Math.random() * online.length)] : null;
  }, [activeChat, employees]);

  const startDM = async (employeeId: string) => {
    try {
      const res = await fetch("/api/chat/channels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      if (res.ok) {
        const newChat = await res.json();
        // If it's truly new, add it to state
        setChats(prev => {
          if (!prev.find(c => c.id === newChat.id)) {
            return [...prev, newChat];
          }
          return prev;
        });
        setActiveChatId(newChat.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeChatId || sending) return;
    const content = input.trim();
    setInput("");

    // Optimistically add user message
    const tempMsg: Message = {
      id: `temp-${Date.now()}`,
      content,
      senderType: "user",
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempMsg]);
    setSending(true);

    try {
      // Save user message
      await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: activeChatId, content }),
      });

      // Get AI response
      const responder = getResponder(content);
      if (responder) {
        setTyping(responder.name);
        // Small delay to feel natural
        await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));

        const res = await fetch("/api/chat/respond", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chatId: activeChatId,
            employeeId: responder.id,
            userMessage: content,
          }),
        });

        if (res.ok) {
          const aiMsg = await res.json();
          setMessages((prev) => [...prev, aiMsg]);
        } else if (res.status === 429) {
          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              content: "AI Rate Limit Exceeded. I couldn't respond because the free tier API limit was reached. Please configure your personal API key in the popup that appeared, and then send your message again!",
              senderType: "ai",
              createdAt: new Date().toISOString(),
              aiEmployee: { name: "System", role: "Error" }
            }
          ]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
      setTyping(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-7rem)]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-7rem)] rounded-2xl overflow-hidden border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.5)] bg-[var(--bg-surface)]">
      {/* ── Sidebar ── */}
      <div className="w-56 shrink-0 border-r border-white/[0.05] flex flex-col bg-white/[0.01]">
        <div className="px-4 py-3 border-b border-white/[0.05]">
          <div className="text-xs font-700 text-white">Company Chat</div>
          <div className="text-[10px] text-slate-600 mt-0.5">{employees.length} team members</div>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {/* Channels */}
          <div className="px-3 mb-1">
            <div className="text-[10px] font-700 text-slate-700 uppercase tracking-widest py-1.5">
              Channels
            </div>
            {chats.filter((c) => c.type === "channel").map((chat) => (
              <button
                key={chat.id}
                onClick={() => setActiveChatId(chat.id)}
                className={`w-full text-left flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm transition-all mb-0.5 ${
                  activeChatId === chat.id
                    ? "bg-white/[0.07] text-white"
                    : "text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]"
                }`}
              >
                <Hash className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate text-[13px]">{chat.name.replace("#", "")}</span>
              </button>
            ))}
          </div>

          {/* DMs */}
          {chats.filter((c) => c.type === "dm").length > 0 && (
            <div className="px-3 mt-2">
              <div className="text-[10px] font-700 text-slate-700 uppercase tracking-widest py-1.5">
                Direct Messages
              </div>
              {chats.filter((c) => c.type === "dm").map((chat) => {
                const emp = employees.find((e) => e.id === chat.employeeId);
                const rgb = emp ? (roleColors[emp.role] ?? "99,102,241") : "99,102,241";
                return (
                  <button
                    key={chat.id}
                    onClick={() => setActiveChatId(chat.id)}
                    className={`w-full text-left flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm transition-all mb-0.5 ${
                      activeChatId === chat.id
                        ? "bg-white/[0.07] text-white"
                        : "text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]"
                    }`}
                  >
                    <div
                      className="w-5 h-5 rounded-md shrink-0 flex items-center justify-center text-[9px] font-700 text-white"
                      style={{ background: `rgba(${rgb},0.3)` }}
                    >
                      {emp ? getInitials(emp.name) : "?"}
                    </div>
                    <span className="truncate text-[13px]">{emp?.name ?? chat.name}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 ml-auto shrink-0" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Team list as DM openers */}
          {employees.filter(emp => !chats.some(c => c.type === "dm" && c.employeeId === emp.id)).length > 0 && (
            <div className="px-3 mt-2">
              <div className="text-[10px] font-700 text-slate-700 uppercase tracking-widest py-1.5">
                Team
              </div>
              {employees.filter(emp => !chats.some(c => c.type === "dm" && c.employeeId === emp.id)).map((emp) => {
                const rgb = roleColors[emp.role] ?? "99,102,241";
                return (
                  <button
                    key={emp.id}
                    onClick={() => startDM(emp.id)}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.03] transition-colors mb-0.5"
                  >
                    <div
                      className="w-5 h-5 rounded-md shrink-0 flex items-center justify-center text-[9px] font-700 text-white"
                      style={{ background: `rgba(${rgb},0.3)` }}
                    >
                      {getInitials(emp.name)}
                    </div>
                    <span className="truncate text-[12px]">{emp.name}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 ml-auto shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Main Chat Area ── */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#040812]">
        {/* Header */}
        <div className="h-14 border-b border-white/[0.05] flex items-center px-5 shrink-0 bg-[#060d1f]/90 backdrop-blur-md">
          {activeChat?.type === "channel" ? (
            <Hash className="w-4 h-4 text-slate-600 mr-2" />
          ) : (
            <MessageSquare className="w-4 h-4 text-slate-600 mr-2" />
          )}
          <span className="font-600 text-sm text-white">
            {activeChat?.name ?? "Select a channel"}
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageSquare className="w-8 h-8 text-slate-700 mb-3" />
              <p className="text-sm text-slate-600">No messages yet. Say hello!</p>
            </div>
          )}
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} userName={userName} />
          ))}
          {typing && <TypingIndicator name={typing} />}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-white/[0.06] p-4 shrink-0">
          <div className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={handleKeyDown}
                placeholder={`Message ${activeChat?.name ?? "team"}... (Enter to send)`}
                disabled={sending}
                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 resize-none focus:outline-none focus:border-blue-500/40 focus:bg-white/[0.06] transition-all"
                style={{ minHeight: "44px" }}
              />
            </div>
            <button
              onClick={sendMessage}
              disabled={!input.trim() || sending || !activeChatId}
              className="btn btn-primary p-3 shrink-0 disabled:opacity-40"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
          <div className="flex items-center gap-1 mt-2">
            <AtSign className="w-3 h-3 text-slate-700" />
            <span className="text-[11px] text-slate-700">Mention a teammate to direct a message to them</span>
          </div>
        </div>
      </div>
    </div>
  );
}
