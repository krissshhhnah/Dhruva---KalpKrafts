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

    if (!user?.companyId) return NextResponse.json([]);

    const employees = await db.aIEmployee.findMany({
      where: { companyId: user.companyId },
      select: { id: true, name: true, role: true, isOnline: true },
      orderBy: { authorityLevel: "desc" },
    });

    return NextResponse.json(employees);
  } catch (err) {
    console.error("[EMPLOYEES]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
