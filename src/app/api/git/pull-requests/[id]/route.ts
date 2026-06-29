import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const pr = await db.pullRequest.findUnique({
      where: { id: params.id },
      include: {
        task: true,
        commits: { orderBy: { createdAt: "desc" } },
        reviews: {
          orderBy: { createdAt: "asc" },
          include: {
            // Need to fetch reviewer details but relation isn't direct in review schema to AIEmployee?
            // Actually Review has reviewerId which is AIEmployee ID but no relation defined? Wait, let's check schema.
          },
        },
      },
    });

    if (!pr) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Patch reviewer name if possible
    const prWithReviewer = { ...pr };
    for (const review of prWithReviewer.reviews) {
      const employee = await db.aIEmployee.findUnique({ where: { id: review.reviewerId } });
      (review as any).reviewerName = employee?.name ?? "Senior Engineer";
      (review as any).reviewerAvatar = employee?.avatar;
    }

    return NextResponse.json(prWithReviewer);
  } catch (err) {
    console.error("[PR GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const pr = await db.pullRequest.findUnique({ where: { id } });
    if (!pr) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (pr.authorId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Revert task status if it exists
    if (pr.taskId) {
      await db.task.update({
        where: { id: pr.taskId },
        data: { status: "in-progress" },
      });
    }

    await db.pullRequest.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[PR DELETE]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
