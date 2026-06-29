import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const project = await db.project.findFirst();
  return NextResponse.json({
    id: project?.id,
    repoStructure: project?.repoStructure,
    filesCount: project?.files?.length
  });
}
