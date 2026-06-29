import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROMPTS, DEFAULT_MODEL, openRouter, executeWithFallback, hasRealKey, RateLimitError } from "@/lib/ai";
import { generateObject } from 'ai';
import { z } from 'zod';

function mockReview() {
  const verdicts = ["approved", "changes-requested", "changes-requested"] as const;
  const verdict = verdicts[Math.floor(Math.random() * verdicts.length)];
  return {
    verdict,
    summary:
      verdict === "approved"
        ? "Solid implementation overall. Auth logic is clean, error handling is consistent, and the types are correct. One minor suggestion about naming below."
        : "Good start but there are some issues to address before merging. The main concern is the missing input validation — this opens an injection vector. Also the async error handling needs to be more defensive.",
    lineComments: [
      { line: 8,  comment: "Consider extracting this into a dedicated `validateInput` helper — it'll make testing much easier.",                type: "suggestion" },
      { line: 14, comment: "Missing null check here. If `user` is undefined this will throw a TypeError at runtime.",                           type: "issue"      },
      { line: 22, comment: "Nice use of the repository pattern here. This makes the data layer swappable.",                                   type: "praise"     },
      { line: 31, comment: "The error message exposes internal detail ('Database connection failed'). Return a generic 500 to the client.",     type: "issue"      },
    ],
    categories: { architecture: 7, naming: 8, performance: 7, security: verdict === "approved" ? 8 : 5, testing: 5 },
    overallScore: verdict === "approved" ? 8 : 5,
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
        project: {
          include: {
            files: { take: 2 },
            company: { include: { employees: { where: { role: "Senior Engineer" }, take: 1 } } },
          },
        },
      },
    });

    if (!pr) return NextResponse.json({ error: "PR not found" }, { status: 404 });

    const reviewer = pr.project.company.employees[0];
    if (!reviewer) return NextResponse.json({ error: "No reviewer available" }, { status: 404 });

    // Get changed file content
    const fileContent = pr.project.files[0]?.content ?? "// No file content available";
    const language = pr.project.files[0]?.language ?? "typescript";

    const user = await db.user.findUnique({ where: { id: session.user.id } });
    const userKey = user?.aiApiKey;

    let reviewData = mockReview();

    if (hasRealKey(userKey)) {
      try {
        const { object } = await executeWithFallback((provider, modelName) => generateObject({
          model: provider(modelName),
          system: PROMPTS.codeReview(fileContent, language, pr.description),
          prompt: "Review this pull request code.",
          schema: z.object({
            verdict: z.enum(["approved", "changes-requested", "comment"]),
            summary: z.string(),
            lineComments: z.array(z.object({
              line: z.number(),
              comment: z.string(),
              type: z.enum(["issue", "suggestion", "praise"])
            })),
            categories: z.object({
              architecture: z.number(),
              naming: z.number(),
              performance: z.number(),
              security: z.number(),
              testing: z.number()
            }),
            overallScore: z.number()
          })
        }), userKey);
        reviewData = object as any;
      } catch (e: any) {
        if (e instanceof RateLimitError) {
          return NextResponse.json({ error: e.message }, { status: 429 });
        }
        console.warn("[CODE REVIEW] AI failed, using mock:", e);
      }
    }

    const review = await db.review.create({
      data: {
        pullRequestId,
        reviewerId: reviewer.id,
        verdict: reviewData.verdict,
        body: reviewData.summary,
        lineComments: JSON.stringify(reviewData.lineComments),
        categories: JSON.stringify(reviewData.categories),
      },
    });

    // Update skill metrics based on review score
    const score = reviewData.overallScore ?? 5;
    await db.skillMetrics.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, problemSolving: score / 10, architecture: score / 10 },
      update: {
        problemSolving: { increment: score > 7 ? 0.4 : 0.1 },
        architecture:   { increment: score > 7 ? 0.3 : 0.1 },
      },
    });

    // Save memory for the reviewer
    const { saveMemory } = await import("@/lib/memory");
    await saveMemory(
      reviewer.id,
      `Reviewed PR #${pr.number} "${pr.title}" — verdict: ${reviewData.verdict}, score: ${score}/10`,
      "observation"
    );

    return NextResponse.json({ ...review, reviewerName: reviewer.name, reviewData });
  } catch (err) {
    console.error("[CODE REVIEW]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
