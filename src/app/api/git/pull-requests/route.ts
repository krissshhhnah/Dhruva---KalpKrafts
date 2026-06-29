import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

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

    const prs = await db.pullRequest.findMany({
      where: { projectId: project.id },
      include: {
        reviews: { take: 1, orderBy: { createdAt: "desc" } },
        task: { select: { ticketId: true, title: true, priority: true } },
        _count: { select: { commits: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(prs);
  } catch (err) {
    console.error("[PRS GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { title, description, branch, taskId } = await req.json();
    if (!title || !branch) return NextResponse.json({ error: "title and branch required" }, { status: 400 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { companyId: true },
    });
    if (!user?.companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

    const project = await db.project.findFirst({ where: { companyId: user.companyId } });
    if (!project) return NextResponse.json({ error: "No project" }, { status: 404 });

    // Get latest commit on this branch
    const latestCommit = await db.commit.findFirst({
      where: { projectId: project.id, branch },
      orderBy: { createdAt: "desc" },
    });

    const prCount = await db.pullRequest.count({ where: { projectId: project.id } });

    const pr = await db.pullRequest.create({
      data: {
        projectId: project.id,
        taskId: taskId ?? null,
        number: prCount + 1,
        title,
        description,
        branch,
        baseBranch: "main",
        authorId: session.user.id,
        status: "open",
        ...(latestCommit ? { commits: { connect: { id: latestCommit.id } } } : {}),
      },
      include: {
        task: { select: { ticketId: true, title: true } },
        reviews: true,
      },
    });

    if (taskId) {
      await db.task.update({
        where: { id: taskId },
        data: { status: "review" },
      });
    }

    return NextResponse.json(pr, { status: 201 });
  } catch (err) {
    console.error("[PRS POST]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
