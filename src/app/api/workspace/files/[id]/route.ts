import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { content } = await req.json();

    const file = await db.projectFile.update({
      where: { id },
      data: { content },
    });

    return NextResponse.json(file);
  } catch (err) {
    console.error("[FILE UPDATE]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
