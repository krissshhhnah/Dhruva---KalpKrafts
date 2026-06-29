import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { companyId: true },
    });

    if (user?.companyId) {
      // Due to onDelete: Cascade on most relations, deleting the company should wipe out 
      // employees, projects, sprints, tasks, PRs, etc. 
      await db.company.delete({
        where: { id: user.companyId },
      });
    }

    // Reset skill metrics and transcript for the user
    await db.skillMetrics.update({
      where: { userId: session.user.id },
      data: {
        problemSolving: 0, architecture: 0, debugging: 0, communication: 0,
        git: 0, testing: 0, security: 0, devops: 0, leadership: 0,
        documentation: 0, database: 0, apiDesign: 0, learningSpeed: 0, consistency: 0,
      }
    }).catch(() => {}); // ignore if it doesn't exist

    await db.engineeringTranscript.update({
      where: { userId: session.user.id },
      data: {
        prsmerged: 0, incidentsSolved: 0, featuresDelivered: 0, bugsFixed: 0,
        codeQualityScore: 0, architectureRating: "Intern", leadershipScore: 0,
        promotionLevel: "Intern", isPublic: false, publicSlug: null,
      }
    }).catch(() => {}); // ignore if it doesn't exist

    // Clear user's company relation
    await db.user.update({
      where: { id: session.user.id },
      data: { companyId: null },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[RESET SIMULATION]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
