import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");
    if (!chatId) return NextResponse.json({ error: "chatId required" }, { status: 400 });

    const messages = await db.message.findMany({
      where: { chatId },
      include: { aiEmployee: { select: { name: true, role: true } } },
      orderBy: { createdAt: "asc" },
      take: 100,
    });

    return NextResponse.json(messages);
  } catch (err) {
    console.error("[MESSAGES GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { chatId, content } = await req.json();
    if (!chatId || !content) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

    const message = await db.message.create({
      data: {
        chatId,
        senderId: session.user.id,
        senderType: "user",
        content,
      },
    });

    return NextResponse.json(message, { status: 201 });
  } catch (err) {
    console.error("[MESSAGES POST]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
