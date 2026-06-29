import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { status } = await req.json();

    if (!["todo", "in-progress", "review", "done"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    // Update the task status
    const task = await db.task.update({
      where: { id: taskId },
      data: { status },
    });

    return NextResponse.json(task);
  } catch (err) {
    console.error("[TASK UPDATE]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
