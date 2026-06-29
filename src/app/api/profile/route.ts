import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      include: {
        company: {
          include: {
            employees: { select: { id: true, name: true, role: true, isOnline: true } },
            sprints: { where: { status: "active" }, take: 1, include: { tasks: true } },
          },
        },
        profile: true,
        skillMetrics: true,
        transcript: true,
      },
    });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      profile: user.profile,
      company: user.company ? {
        ...user.company,
        techStack: user.company.techStack ? JSON.parse(user.company.techStack) : null,
        architecture: user.company.architecture ? JSON.parse(user.company.architecture) : null,
        clients: user.company.clients ? JSON.parse(user.company.clients) : [],
        employees: user.company.employees,
        activeSprint: user.company.sprints[0] ?? null,
      } : null,
      skillMetrics: user.skillMetrics,
      transcript: user.transcript,
    });
  } catch (err) {
    console.error("[PROFILE]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const data = await req.json();

    if (data.aiApiKey !== undefined) {
      await db.user.update({
        where: { id: session.user.id },
        data: { aiApiKey: data.aiApiKey },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[PROFILE PATCH]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
