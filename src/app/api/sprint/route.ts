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
    if (!user?.companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

    const sprint = await db.sprint.findFirst({
      where: { companyId: user.companyId, status: "active" },
      include: {
        tasks: { 
          orderBy: { createdAt: "asc" },
          include: { assignee: true, aiAssignee: true }
        },
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(sprint);
  } catch (err) {
    console.error("[SPRINT GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
