import { db } from "./db";

type MemoryType = "conversation" | "observation" | "feedback" | "event";

/**
 * Save a memory entry for an AI employee.
 */
export async function saveMemory(
  employeeId: string,
  content: string,
  type: MemoryType = "conversation"
) {
  return db.agentMemory.create({
    data: { employeeId, content, type },
  });
}

/**
 * Get the most recent N memories for an AI employee.
 * Used to inject context into AI prompts.
 */
export async function getRelevantMemory(
  employeeId: string,
  limit = 10
): Promise<string[]> {
  const memories = await db.agentMemory.findMany({
    where: { employeeId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return memories
    .reverse() // chronological order
    .map((m) => `[${m.type.toUpperCase()}] ${m.content}`);
}

/**
 * Build a memory context string suitable for injecting into a system prompt.
 */
export async function buildMemoryContext(employeeId: string): Promise<string> {
  const memories = await getRelevantMemory(employeeId, 10);
  if (memories.length === 0) return "";
  return `\n\nYour memory from past interactions:\n${memories.join("\n")}`;
}
