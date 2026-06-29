import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROMPTS, FAST_MODEL, openRouter, executeWithFallback, hasRealKey, RateLimitError } from "@/lib/ai";
import { generateObject } from 'ai';
import { z } from 'zod';

function mockQA(taskTitle: string) {
  return {
    testSuite: `${taskTitle} — Test Suite`,
    tests: [
      { name: "Should return 200 with valid credentials",        description: "Happy path: valid email + password returns JWT",             status: "pass", errorMessage: null,                                             category: "unit"        },
      { name: "Should return 401 with invalid password",         description: "Invalid password returns 401 Unauthorized",                  status: "pass", errorMessage: null,                                             category: "unit"        },
      { name: "Should handle empty email field",                 description: "Empty email should return 400 Bad Request",                  status: "pass", errorMessage: null,                                             category: "unit"        },
      { name: "Should prevent SQL injection in email field",     description: "Email field with SQL injection chars should be sanitized",   status: "fail", errorMessage: "Input not sanitized: raw SQL passed to query",     category: "security"    },
      { name: "Should respond within 200ms",                     description: "Auth endpoint must meet SLA of 200ms p95",                  status: "pass", errorMessage: null,                                             category: "performance" },
      { name: "Should invalidate previous session on re-login",  description: "Re-login should rotate session token",                      status: "fail", errorMessage: "Old session token still valid after re-login",     category: "integration" },
    ],
  };
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { pullRequestId } = await req.json();
    if (!pullRequestId) return NextResponse.json({ error: "pullRequestId required" }, { status: 400 });

    const pr = await db.pullRequest.findUnique({
      where: { id: pullRequestId },
      include: {
        task: true,
        project: { include: { files: { take: 1 } } },
      },
    });
    if (!pr) return NextResponse.json({ error: "PR not found" }, { status: 404 });

    const taskTitle = pr.task?.title ?? pr.title;
    const fileContent = pr.project.files[0]?.content ?? "";
    const language = pr.project.files[0]?.language ?? "typescript";

    const user = await db.user.findUnique({ where: { id: session.user.id } });
    const userKey = user?.aiApiKey;

    let qaData = mockQA(taskTitle);

    if (hasRealKey(userKey)) {
      try {
        const { object } = await executeWithFallback((provider, modelName) => generateObject({
          model: provider(modelName),
          system: PROMPTS.qaTestGenerator(taskTitle, fileContent, language),
          prompt: "Generate a QA test suite for this code.",
          schema: z.object({
            testSuite: z.string(),
            tests: z.array(z.object({
              name: z.string(),
              description: z.string(),
              status: z.enum(["pass", "fail"]),
              errorMessage: z.string().nullable(),
              category: z.enum(["unit", "integration", "security", "performance"])
            }))
          })
        }), userKey);
        qaData = object as any;
      } catch (e: any) {
        if (e instanceof RateLimitError) {
          return NextResponse.json({ error: e.message }, { status: 429 });
        }
        console.warn("[QA] AI failed, using mock:", e);
      }
    }

    // Create bug tasks for failing tests
    if (pr.task?.sprintId) {
      const failingTests = qaData.tests.filter((t: { status: string }) => t.status === "fail");
      if (failingTests.length > 0) {
        const existingCount = await db.task.count({ where: { sprintId: pr.task.sprintId } });
        await db.task.createMany({
          data: failingTests.map((t: { name: string; errorMessage?: string | null }, i: number) => ({
            sprintId: pr.task!.sprintId,
            ticketId: `BUG-${existingCount + i + 1}`,
            title: `[QA Fail] ${t.name}`,
            description: t.errorMessage ?? "Test failure detected by QA engine",
            type: "bug",
            priority: "high",
            status: "todo",
            storyPoints: 2,
          })),
        });
      }
    }

    // Update testing skill
    const passRate = qaData.tests.filter((t: { status: string }) => t.status === "pass").length / qaData.tests.length;
    await db.skillMetrics.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, testing: passRate },
      update: { testing: { increment: passRate * 0.3 } },
    });

    return NextResponse.json(qaData);
  } catch (err) {
    console.error("[QA]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
