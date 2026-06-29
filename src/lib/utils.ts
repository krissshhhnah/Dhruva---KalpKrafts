import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return formatDate(d);
}

export function generateTicketId(prefix = "EV"): string {
  const num = Math.floor(Math.random() * 900) + 100;
  return `${prefix}-${num}`;
}

export function generateCommitSha(): string {
  return Math.random().toString(16).slice(2, 9);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-");
}

export function generateEmployeeId(): string {
  const prefix = "EV";
  const year = new Date().getFullYear();
  const num = String(Math.floor(Math.random() * 9000) + 1000);
  return `${prefix}-${year}-${num}`;
}

export const ENGINEERING_LEVELS = [
  "Intern",
  "Junior Engineer",
  "Software Engineer",
  "Software Engineer II",
  "Senior Engineer",
  "Lead Engineer",
  "Principal Architect",
] as const;

export type EngineeringLevel = (typeof ENGINEERING_LEVELS)[number];

export function getNextLevel(current: EngineeringLevel): EngineeringLevel | null {
  const idx = ENGINEERING_LEVELS.indexOf(current);
  if (idx === -1 || idx === ENGINEERING_LEVELS.length - 1) return null;
  return ENGINEERING_LEVELS[idx + 1];
}

export function parseLanguages(raw: string): string[] {
  try {
    return JSON.parse(raw);
  } catch {
    return raw.split(",").map((l) => l.trim());
  }
}
