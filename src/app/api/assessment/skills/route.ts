import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

const calculateLevel = (metrics: any) => {
  if (!metrics) return { title: "Intern", progress: 0, next: "Junior" };
  
  // Calculate average of all 14 skills
  const skills = [
    metrics.problemSolving, metrics.architecture, metrics.debugging,
    metrics.communication, metrics.git, metrics.testing, metrics.security,
    metrics.devops, metrics.leadership, metrics.documentation,
    metrics.database, metrics.apiDesign, metrics.learningSpeed, metrics.consistency
  ];
  
  const avg = skills.reduce((a, b) => a + b, 0) / skills.length;
  
  if (avg < 2) return { title: "Intern", progress: (avg / 2) * 100, next: "Junior" };
  if (avg < 5) return { title: "Junior", progress: ((avg - 2) / 3) * 100, next: "Mid-Level" };
  if (avg < 8) return { title: "Mid-Level", progress: ((avg - 5) / 3) * 100, next: "Senior" };
  return { title: "Senior", progress: ((avg - 8) / 2) * 100, next: "Staff" };
};

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let metrics = await db.skillMetrics.findUnique({
      where: { userId: session.user.id },
    });

    if (!metrics) {
      // Create default metrics if not exists
      metrics = await db.skillMetrics.create({
        data: { userId: session.user.id },
      });
    }

    const level = calculateLevel(metrics);

    return NextResponse.json({ metrics, level });
  } catch (err) {
    console.error("[SKILLS GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
