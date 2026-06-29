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

    const chats = await db.chat.findMany({
      where: { companyId: user.companyId },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(chats);
  } catch (err) {
    console.error("[CHANNELS]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { companyId: true },
    });

    if (!user?.companyId) return NextResponse.json({ error: "No company" }, { status: 400 });

    const { employeeId } = await req.json();
    if (!employeeId) return NextResponse.json({ error: "employeeId required" }, { status: 400 });

    // Check if DM already exists
    const existingChat = await db.chat.findFirst({
      where: {
        companyId: user.companyId,
        type: "dm",
        employeeId: employeeId,
      },
    });

    if (existingChat) {
      return NextResponse.json(existingChat);
    }

    const employee = await db.aIEmployee.findUnique({
      where: { id: employeeId },
      select: { name: true },
    });

    if (!employee) return NextResponse.json({ error: "Employee not found" }, { status: 404 });

    const newChat = await db.chat.create({
      data: {
        companyId: user.companyId,
        type: "dm",
        name: employee.name,
        employeeId: employeeId,
      },
    });

    return NextResponse.json(newChat);
  } catch (err) {
    console.error("[CHANNELS POST]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
