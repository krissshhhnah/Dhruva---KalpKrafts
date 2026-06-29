import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { message, branch, fileId, content } = await req.json();
    if (!message || !branch) return NextResponse.json({ error: "message and branch required" }, { status: 400 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { companyId: true },
    });
    if (!user?.companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

    const project = await db.project.findFirst({ where: { companyId: user.companyId } });
    if (!project) return NextResponse.json({ error: "No project" }, { status: 404 });

    // Save file content if provided
    if (fileId && content !== undefined) {
      await db.projectFile.update({ where: { id: fileId }, data: { content } });
    }

    // Get file info for diff
    const file = fileId ? await db.projectFile.findUnique({ where: { id: fileId }, select: { path: true, name: true } }) : null;

    const commit = await db.commit.create({
      data: {
        projectId: project.id,
        message,
        branch,
        authorId: session.user.id,
        diff: JSON.stringify({
          files: file ? [{ path: file.path, additions: content?.split("\n").length ?? 0, deletions: 0 }] : [],
          summary: message,
        }),
      },
    });

    // Increment git skill
    await db.skillMetrics.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, git: 1 },
      update: { git: { increment: 0.5 }, consistency: { increment: 0.2 } },
    });

    return NextResponse.json(commit, { status: 201 });
  } catch (err) {
    console.error("[GIT COMMIT]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
