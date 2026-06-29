import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { complete, PROMPTS, FAST_MODEL, openRouter, executeWithFallback, hasRealKey, RateLimitError } from "@/lib/ai";
import { generateObject } from 'ai';
import { z } from 'zod';

// Deterministic mock sprint — good enough for UI dev without an API key
function mockSprint(companyName: string, sprintNumber: number) {
  const base = (sprintNumber - 1) * 8 + 1;
  return {
    goal: `Harden the authentication service and ship the self-serve onboarding flow for ${companyName}`,
    tasks: [
      {
        ticketId: `EV-${base}`,
        title: "Implement OAuth2 PKCE flow for third-party integrations",
        description: "Add PKCE support to the existing OAuth2 flow so external partners can integrate securely. This involves updating the auth service, adding a code_challenge parameter, and writing migration tests.",
        type: "feature",
        priority: "high",
        storyPoints: 8,
        acceptanceCriteria: ["PKCE challenge/verify working", "Integration tests pass", "Docs updated"],
      },
      {
        ticketId: `EV-${base + 1}`,
        title: "Fix session token expiry race condition",
        description: "Under high concurrency, expired sessions are occasionally not invalidated correctly. Traced to a missing atomic check in the Redis TTL handler. Needs a distributed lock.",
        type: "bug",
        priority: "critical",
        storyPoints: 5,
        acceptanceCriteria: ["Race condition reproduced in test", "Atomic lock implemented", "Load test passes"],
        assigneeRole: "Senior Engineer",
      },
      {
        ticketId: `EV-${base + 2}`,
        title: "Build self-serve onboarding wizard (Step 1-3)",
        description: "Create the first three steps of the onboarding wizard: account setup, team invite, and product walkthrough. Uses the existing form components from the design system.",
        type: "feature",
        priority: "high",
        storyPoints: 5,
        acceptanceCriteria: ["Steps render correctly", "Progress saved between steps", "Analytics events fired"],
        assigneeRole: "intern",
      },
      {
        ticketId: `EV-${base + 3}`,
        title: "Add rate limiting to /api/auth endpoints",
        description: "Implement token-bucket rate limiting on all authentication endpoints to prevent brute-force attacks. Use the existing Redis infrastructure.",
        type: "security",
        priority: "high",
        storyPoints: 3,
        acceptanceCriteria: ["Rate limit header returned", "429 after threshold", "Bypass for internal IPs"],
        assigneeRole: "Security Engineer",
      },
      {
        ticketId: `EV-${base + 4}`,
        title: "Refactor database connection pooling",
        description: "The current Prisma connection pool defaults are causing timeout errors under sustained load. Profile and tune pool size, connection timeout, and idle timeout.",
        type: "tech-debt",
        priority: "medium",
        storyPoints: 3,
        acceptanceCriteria: ["p99 latency improved by 20%", "No connection timeout errors in staging load test"],
        assigneeRole: "DevOps Engineer",
      },
      {
        ticketId: `EV-${base + 5}`,
        title: "Write unit tests for payment webhook handler",
        description: "The payment webhook handler has 0% test coverage. Add unit tests for all payment event types, including failure scenarios and idempotency key handling.",
        type: "tech-debt",
        priority: "medium",
        storyPoints: 3,
        acceptanceCriteria: [">80% coverage", "All event types covered", "Failure scenarios included"],
        assigneeRole: "QA Engineer",
      },
      {
        ticketId: `EV-${base + 6}`,
        title: "Add dark mode to the settings dashboard",
        description: "Implement a dark/light toggle in user settings. The theme should persist in localStorage and respect OS-level prefers-color-scheme by default.",
        type: "feature",
        priority: "low",
        storyPoints: 2,
        acceptanceCriteria: ["Toggle works", "Persists across sessions", "OS preference respected"],
        assigneeRole: "intern",
      },
    ],
  };
}

export async function POST() {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      include: {
        profile: true,
        company: {
          include: {
            projects: { take: 1 },
            sprints: { orderBy: { createdAt: "desc" }, take: 1 },
            employees: true,
          },
        },
      },
    });

    if (!user?.company) return NextResponse.json({ error: "No company" }, { status: 404 });
    if (!user.company.projects[0]) return NextResponse.json({ error: "No project" }, { status: 404 });

    const userKey = user?.aiApiKey;

    const sprintNumber = (user.company.sprints[0]?.number ?? 0) + 1;
    const techStack = user.company.techStack
      ? Object.values(JSON.parse(user.company.techStack)).flat().slice(0, 8).join(", ")
      : "TypeScript, React, Node.js, PostgreSQL";

    const completedWork = user.company.sprints[0]?.goal ?? "";
    const userProfile = user.profile 
      ? `${user.profile.level} ${user.profile.careerPath} Engineer. Skills: ${user.profile.languages}`
      : "Junior Full Stack Engineer";

    let sprintData = mockSprint(user.company.name, sprintNumber);

    if (hasRealKey(userKey)) {
      try {
        const projectName = user.company.projects[0]?.name ?? "Core Platform";
        const projectDesc = user.company.projects[0]?.description ?? "Main monolith and supporting services";

        const { object } = await executeWithFallback((provider, modelName) => generateObject({
          model: provider(modelName),
          system: PROMPTS.sprintGenerator(user.company.name, techStack, sprintNumber, completedWork, userProfile, projectName, projectDesc),
          prompt: "Generate the next logical sprint for our engineering team.",
          schema: z.object({
            goal: z.string().describe("1 sentence, specific engineering goal"),
            tasks: z.array(
              z.object({
                ticketId: z.string(),
                title: z.string(),
                description: z.string().describe("2-3 sentences, technical, specific"),
                type: z.enum(["feature", "bug", "tech-debt", "security"]),
                priority: z.enum(["critical", "high", "medium", "low"]),
                storyPoints: z.number().describe("1-13 fibonacci"),
                acceptanceCriteria: z.array(z.string()),
                assigneeRole: z.enum(["intern", "Senior Engineer", "QA Engineer", "DevOps Engineer", "Security Engineer"]).optional()
              })
            )
          })
        }), userKey);
        sprintData = object;
      } catch (e: any) {
        if (e instanceof RateLimitError) {
          return NextResponse.json({ error: e.message }, { status: 429 });
        }
        console.warn("[SPRINT GEN] AI failed, using mock:", e);
      }
    }

    // Mark previous sprint as completed
    if (user.company.sprints[0]) {
      await db.sprint.update({
        where: { id: user.company.sprints[0].id },
        data: { status: "completed" },
      });
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 14);

    const sprint = await db.sprint.create({
      data: {
        companyId: user.company.id,
        projectId: user.company.projects[0].id,
        number: sprintNumber,
        goal: sprintData.goal,
        startDate,
        endDate,
        status: "active",
        tasks: {
          create: sprintData.tasks.map((t: any) => {
            const isIntern = t.assigneeRole === "intern" || !t.assigneeRole;
            const aiEmployee = !isIntern 
              ? user.company?.employees.find((e: any) => e.role === t.assigneeRole)
              : null;

            return {
              ticketId: t.ticketId,
              title: t.title,
              description: t.description,
              type: t.type,
              priority: t.priority,
              storyPoints: t.storyPoints,
              status: "todo",
              assigneeId: isIntern ? user.id : null,
              aiAssigneeId: aiEmployee ? aiEmployee.id : null,
            };
          }),
        },
      },
      include: { 
        tasks: {
          include: { assignee: true, aiAssignee: true }
        }
      },
    });

    // Update company's currentSprintId
    await db.company.update({
      where: { id: user.company.id },
      data: { currentSprintId: sprint.id },
    });

    return NextResponse.json(sprint, { status: 201 });
  } catch (err) {
    console.error("[SPRINT GENERATE]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
