import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const incident = await db.incident.findUnique({ where: { id: params.id } });
    if (!incident) return NextResponse.json({ error: "Incident not found" }, { status: 404 });

    const timeToResolve = Math.floor((Date.now() - incident.createdAt.getTime()) / 60000); // minutes

    const resolvedIncident = await db.incident.update({
      where: { id: params.id },
      data: {
        status: "resolved",
        resolvedBy: session.user.id,
        resolvedAt: new Date(),
        timeToResolve,
      },
    });

    // Update skill metrics (Debugging & DevOps)
    await db.skillMetrics.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, debugging: 0.5, devops: 0.2 },
      update: {
        debugging: { increment: incident.severity === "P1" ? 0.4 : 0.2 },
        devops: { increment: 0.1 },
        problemSolving: { increment: 0.2 },
      },
    });

    // Update transcript
    await db.engineeringTranscript.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, incidentsSolved: 1 },
      update: { incidentsSolved: { increment: 1 } },
    });

    return NextResponse.json(resolvedIncident);
  } catch (err) {
    console.error("[INCIDENT RESOLVE]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
