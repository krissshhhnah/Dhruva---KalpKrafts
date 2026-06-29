import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { salary, equity } = await req.json();

    if (salary === undefined || equity === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    let profile = await db.profile.findUnique({ where: { userId: session.user.id } });
    
    if (!profile) {
      profile = await db.profile.create({
        data: {
          userId: session.user.id,
          careerPath: "backend", // fallback
          level: "intermediate",
          languages: "[]",
          currentRole: "Engineer",
          currentSalary: parseInt(salary),
          equity: parseFloat(equity),
        },
      });
    } else {
      profile = await db.profile.update({
        where: { userId: session.user.id },
        data: {
          currentSalary: parseInt(salary),
          equity: parseFloat(equity),
        },
      });
    }

    return NextResponse.json({ success: true, profile }, { status: 200 });
  } catch (err) {
    console.error("[ONBOARDING_FINALIZE]", err);
    return NextResponse.json({ error: "Failed to finalize onboarding" }, { status: 500 });
  }
}
