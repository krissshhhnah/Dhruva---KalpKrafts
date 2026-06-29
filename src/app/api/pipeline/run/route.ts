import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { pullRequestId } = await req.json();
    if (!pullRequestId) return NextResponse.json({ error: "pullRequestId required" }, { status: 400 });

    const pr = await db.pullRequest.findUnique({
      where: { id: pullRequestId },
      include: { task: true },
    });
    if (!pr) return NextResponse.json({ error: "PR not found" }, { status: 404 });

    // Mark PR as merged
    await db.pullRequest.update({
      where: { id: pullRequestId },
      data: { status: "merged" },
    });

    // Mark associated task as done if exists
    if (pr.task) {
      await db.task.update({
        where: { id: pr.task.id },
        data: { status: "done" },
      });
      // Increment skill consistency for task completion
      await db.skillMetrics.update({
        where: { userId: session.user.id },
        data: { consistency: { increment: 0.5 }, problemSolving: { increment: 0.3 } },
      });
    }

    // Determine random failure (20% chance)
    const fails = Math.random() < 0.2;
    const failStage = fails ? ["lint", "test", "build", "deploy"][Math.floor(Math.random() * 4)] : null;

    const pipelineStages = [
      { name: "lint", status: failStage === "lint" ? "failed" : "success" },
      { name: "test", status: failStage === "lint" ? "pending" : failStage === "test" ? "failed" : "success" },
      { name: "build", status: failStage === "lint" || failStage === "test" ? "pending" : failStage === "build" ? "failed" : "success" },
      { name: "deploy", status: failStage === "lint" || failStage === "test" || failStage === "build" ? "pending" : failStage === "deploy" ? "failed" : "success" },
    ];

    const deploymentStatus = fails ? "failed" : "success";
    const version = `v1.0.${Math.floor(Math.random() * 1000)}`;

    const deployment = await db.deployment.create({
      data: {
        projectId: pr.projectId,
        version,
        status: deploymentStatus,
        pipeline: JSON.stringify(pipelineStages),
        logs: JSON.stringify([
          "[SYSTEM] Starting pipeline run...",
          `[GIT] Checked out branch ${pr.branch}`,
          fails ? `[ERROR] Pipeline failed at stage: ${failStage}` : "[SUCCESS] Pipeline completed successfully.",
        ]),
        deployedAt: fails ? null : new Date(),
      },
    });

    if (!fails) {
      // Update devops skill for successful deployment
      await db.skillMetrics.upsert({
        where: { userId: session.user.id },
        create: { userId: session.user.id, devops: 0.5 },
        update: { devops: { increment: 0.2 } },
      });
    }

    return NextResponse.json(deployment);
  } catch (err) {
    console.error("[PIPELINE RUN]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { companyId: true },
    });
    if (!user?.companyId) return NextResponse.json([]);

    const project = await db.project.findFirst({ where: { companyId: user.companyId } });
    if (!project) return NextResponse.json([]);

    const deployments = await db.deployment.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(deployments);
  } catch (err) {
    console.error("[PIPELINE GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
