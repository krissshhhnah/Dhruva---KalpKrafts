import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { companyId: true },
    });

    // Delete company if they own it (to clean up cascades)
    if (user?.companyId) {
      await db.company.delete({
        where: { id: user.companyId },
      }).catch(() => {}); // ignore if it fails
    }

    // Delete the user record (which cascades to Profile, Accounts, Sessions, etc)
    await db.user.delete({
      where: { id: session.user.id },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE ACCOUNT]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
