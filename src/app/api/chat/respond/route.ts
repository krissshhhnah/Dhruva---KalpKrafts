import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { complete, DEFAULT_MODEL, hasRealKey, RateLimitError } from "@/lib/ai";
import { buildMemoryContext, saveMemory } from "@/lib/memory";

function buildSystemPrompt(
  employee: { name: string; role: string; personality: string; communicationStyle: string; authorityLevel: number },
  companyName: string,
  memoryContext: string
): string {
  const personality = JSON.parse(employee.personality) as {
    traits: string[];
    tone: string;
    goals: string[];
    quirks: string[];
  };

  return `You are ${employee.name}, a ${employee.role} at ${companyName}.

Your personality traits: ${personality.traits.join(", ")}
Your tone: ${personality.tone}
Your communication style: ${employee.communicationStyle}
Your authority level: ${employee.authorityLevel}/10
Your professional goals: ${personality.goals.join(", ")}
Your quirks: ${personality.quirks.join(", ")}

You are responding in a company chat. Be authentic to your personality. Keep responses concise (1-3 short paragraphs max). Use Slack-like informal formatting. Don't use markdown headers. Use emojis sparingly and only when they fit your personality.

You are NOT an AI assistant — you are a real employee who happens to be talking to a colleague. Never break character.${memoryContext}`;
}

// Fallback responses when no API key is set
function getMockResponse(employeeName: string, role: string, userMessage: string): string {
  const responses: Record<string, string[]> = {
    "Engineering Manager": [
      `Hey! Good question. Let's sync on this in the next standup. For now, keep moving on your current ticket — we're tight on sprint time. 💪`,
      `I saw your message. I'd prioritize the critical bug first before picking up new work. Ping me if you're blocked.`,
      `Solid progress! One thing — make sure you're updating your ticket status in Jira as you go. The PM keeps asking about velocity.`,
    ],
    "Senior Engineer": [
      `Honestly? I'd refactor that part while you're in there. It's going to bite us again in 2 sprints. Leave it better than you found it.`,
      `The N+1 query issue is real. Add a select with include or use DataLoader if you're hitting this from multiple places.`,
      `LGTM with nits. Drop a comment explaining the why behind that regex — future-you will thank you.`,
    ],
    "Product Manager": [
      `From a product perspective, the priority is clear: the auth flow needs to be bulletproof before we talk new features. Users are dropping at sign-up.`,
      `I just got off a call with Kairos Bank. They're asking about multi-currency support again. Can we estimate this for next sprint?`,
      `Great work on the last PR! Quick question — does this change affect the mobile flow at all? We need to loop in the mobile team if so.`,
    ],
    HR: [
      `Hey! Just checking in — how's your first week going? Don't hesitate to reach out if you need anything at all. 😊`,
      `Friendly reminder: 1-on-1 with Marcus is scheduled for Thursday. He's super approachable — it's a great opportunity to ask questions.`,
    ],
    "QA Engineer": [
      `I've flagged a test case for this. The edge case with empty arrays isn't handled — I'll open a ticket.`,
      `The regression tests passed. One thing: the timeout on the payment service test is set too low. It's causing flaky failures in CI.`,
    ],
    "DevOps Engineer": [
      `Deployment pipeline is green. If you're seeing issues locally, try rebuilding your Docker image — there was a base image update.`,
      `I automated the rollback script last night. If prod breaks, it's now one command: deploy:rollback. You're welcome. 😄`,
    ],
  };

  const pool = responses[role] ?? [
    `Thanks for the message! I'll look into this and get back to you.`,
    `On it. Let me check and circle back.`,
  ];

  return pool[Math.floor(Math.random() * pool.length)];
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { chatId, employeeId, userMessage } = await req.json();
    if (!chatId || !employeeId || !userMessage) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // Fetch employee + company
    const employee = await db.aIEmployee.findUnique({
      where: { id: employeeId },
      include: { company: { select: { name: true } } },
    });

    if (!employee) return NextResponse.json({ error: "Employee not found" }, { status: 404 });

    const user = await db.user.findUnique({ where: { id: session.user.id } });
    const userKey = user?.aiApiKey;

    let responseContent: string;

    if (hasRealKey(userKey)) {
      const memoryContext = await buildMemoryContext(employeeId);
      const systemPrompt = buildSystemPrompt(employee, employee.company.name, memoryContext);

      try {
        responseContent = await complete(userMessage, {
          model: DEFAULT_MODEL,
          systemPrompt,
          temperature: 0.85,
          maxTokens: 500,
          userKey,
        });
      } catch (e: any) {
        if (e instanceof RateLimitError) {
          return NextResponse.json({ error: e.message }, { status: 429 });
        }
        console.warn("[CHAT] AI failed, using mock:", e);
        responseContent = getMockResponse(employee.name, employee.role, userMessage);
      }
    } else {
      responseContent = getMockResponse(employee.name, employee.role, userMessage);
    }

    // Save AI response to DB
    const aiMessage = await db.message.create({
      data: {
        chatId,
        aiEmployeeId: employeeId,
        senderType: "ai",
        content: responseContent,
      },
      include: { aiEmployee: { select: { name: true, role: true } } },
    });

    // Save memory entry
    await saveMemory(
      employeeId,
      `User said: "${userMessage}" — I responded: "${responseContent.slice(0, 200)}"`,
      "conversation"
    );

    return NextResponse.json(aiMessage);
  } catch (err) {
    console.error("[CHAT RESPOND]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
