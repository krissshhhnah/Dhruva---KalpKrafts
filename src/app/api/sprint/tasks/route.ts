import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { taskId, status } = await req.json();
    if (!taskId || !status) return NextResponse.json({ error: "taskId and status required" }, { status: 400 });

    const validStatuses = ["todo", "in-progress", "review", "done"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const task = await db.task.update({
      where: { id: taskId },
      data: { status, updatedAt: new Date() },
    });

    // Update skill metrics when task completes
    if (status === "done") {
      await db.skillMetrics.upsert({
        where: { userId: session.user.id },
        create: { userId: session.user.id, consistency: 1 },
        update: { consistency: { increment: 0.5 }, problemSolving: { increment: 0.3 } },
      });
    }

    return NextResponse.json(task);
  } catch (err) {
    console.error("[TASKS PATCH]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
