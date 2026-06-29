import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { complete, PROMPTS } from "@/lib/ai";

const hasRealKey = () =>
  process.env.OPENROUTER_API_KEY && !process.env.OPENROUTER_API_KEY.includes("placeholder");

const MOCK_EVENTS = [
  {
    type: "client-requirement-change",
    title: "Kairos Bank requests real-time notifications",
    description: "Kairos Bank (Nigeria) has escalated a request for real-time push notifications on all payment events. This was not in the original scope.",
    impact: { urgency: "high", affectedAreas: ["notification-service", "payment-service"], sprintImpact: "Adds ~5 story points to current sprint" },
  },
  {
    type: "security-audit",
    title: "SOC2 audit scheduled for next week",
    description: "The compliance team has announced an unplanned SOC2 audit. All auth-related code must be reviewed and documentation must be up to date.",
    impact: { urgency: "critical", affectedAreas: ["auth-service", "security"], sprintImpact: "All engineers should prioritize security review tasks" },
  },
  {
    type: "emergency-bug",
    title: "P1: Payment webhook failures in production",
    description: "Finko Corp reported that webhook deliveries have been failing silently since the last deployment. Root cause unknown.",
    impact: { urgency: "critical", affectedAreas: ["payment-service", "webhook-handler"], sprintImpact: "Hotfix required immediately — current sprint paused" },
  },
];

export async function POST() {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      include: {
        company: {
          include: {
            events: { orderBy: { createdAt: "desc" }, take: 3 },
            sprints: { where: { status: "active" }, take: 1 },
          },
        },
      },
    });

    if (!user?.company) return NextResponse.json({ error: "No company found" }, { status: 404 });

    let eventData = MOCK_EVENTS[Math.floor(Math.random() * MOCK_EVENTS.length)];

    if (hasRealKey()) {
      try {
        const recentEventTypes = user.company.events.map((e) => e.type);
        const sprintTheme = user.company.sprints[0]?.goal ?? "Core feature development";
        const raw = await complete(
          PROMPTS.dynamicWorldEvent(user.company.name, sprintTheme, recentEventTypes),
          { json: true, maxTokens: 500, temperature: 0.9 }
        );
        eventData = JSON.parse(raw);
      } catch (e) {
        console.warn("[EVENTS] AI generation failed, using mock:", e);
      }
    }

    const event = await db.worldEvent.create({
      data: {
        companyId: user.company.id,
        type: eventData.type,
        title: eventData.title,
        description: eventData.description,
        impact: JSON.stringify(eventData.impact),
      },
    });

    return NextResponse.json(event, { status: 201 });
  } catch (err) {
    console.error("[EVENTS GENERATE]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { companyId: true },
    });

    if (!user?.companyId) return NextResponse.json([]);

    const events = await db.worldEvent.findMany({
      where: { companyId: user.companyId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json(events);
  } catch (err) {
    console.error("[EVENTS GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
