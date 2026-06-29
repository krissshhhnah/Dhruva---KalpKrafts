import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { fileId, content } = await req.json();
    if (!fileId || content === undefined) {
      return NextResponse.json({ error: "fileId and content required" }, { status: 400 });
    }

    const file = await db.projectFile.update({
      where: { id: fileId },
      data: { content, updatedAt: new Date() },
    });

    return NextResponse.json(file);
  } catch (err) {
    console.error("[FILE PATCH]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
