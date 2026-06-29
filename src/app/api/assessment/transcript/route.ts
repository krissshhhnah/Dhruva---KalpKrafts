import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let transcript = await db.engineeringTranscript.findUnique({
      where: { userId: session.user.id },
    });

    if (!transcript) {
      transcript = await db.engineeringTranscript.create({
        data: { userId: session.user.id },
      });
    }

    // Also return user profile and company info for the transcript
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      include: { profile: true, company: true },
    });

    return NextResponse.json({ transcript, user });
  } catch (err) {
    console.error("[TRANSCRIPT GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { isPublic } = await req.json();

    let slug = null;
    if (isPublic) {
      const user = await db.user.findUnique({ where: { id: session.user.id } });
      const baseSlug = user?.name?.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'engineer';
      slug = `${baseSlug}-${Math.random().toString(36).substring(2, 8)}`;
    }

    const transcript = await db.engineeringTranscript.update({
      where: { userId: session.user.id },
      data: { isPublic, ...(slug ? { publicSlug: slug } : {}) },
    });

    return NextResponse.json(transcript);
  } catch (err) {
    console.error("[TRANSCRIPT PATCH]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
