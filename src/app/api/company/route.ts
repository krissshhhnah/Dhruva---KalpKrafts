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

    const company = await db.company.findUnique({
      where: { id: user.companyId },
      include: {
        employees: { orderBy: { authorityLevel: "desc" } },
        sprints: {
          where: { status: "active" },
          take: 1,
        },
      },
    });

    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });

    return NextResponse.json(company);
  } catch (err) {
    console.error("[COMPANY GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
