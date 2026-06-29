import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { complete, PROMPTS, FAST_MODEL } from "@/lib/ai";

const hasRealKey = () =>
  process.env.OPENROUTER_API_KEY &&
  !process.env.OPENROUTER_API_KEY.includes("placeholder") &&
  !process.env.OPENROUTER_API_KEY.includes("YOUR_KEY");

function mockIncident(companyName: string) {
  const incidents = [
    { title: "Database Connection Pool Exhaustion", type: "db-crash", severity: "P1", description: "The primary database is rejecting new connections. The API is returning 503s for 80% of requests." },
    { title: "Memory Leak in Background Workers", type: "memory-leak", severity: "P2", description: "Background workers are OOM crashing every 15 minutes. Processing queue is backing up." },
    { title: "Stripe Webhook Parsing Failure", type: "payment-failure", severity: "P1", description: "Customers are being charged but their accounts are not being upgraded. The webhook signature verification is failing." },
  ];
  return incidents[Math.floor(Math.random() * incidents.length)];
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

    const incidents = await db.incident.findMany({
      where: { companyId: user.companyId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(incidents);
  } catch (err) {
    console.error("[INCIDENTS GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      include: {
        company: { include: { sprints: { where: { status: "active" }, take: 1 } } }
      },
    });
    if (!user?.company) return NextResponse.json({ error: "No company" }, { status: 404 });

    const sprint = user.company.sprints[0];
    const sprintDesc = sprint ? sprint.goal : "No active sprint";

    let incidentData = mockIncident(user.company.name);

    if (hasRealKey()) {
      try {
        const raw = await complete(
          PROMPTS.dynamicWorldEvent(user.company.name, sprintDesc, []),
          { json: true, model: FAST_MODEL, temperature: 0.8, maxTokens: 800 }
        );
        const data = JSON.parse(raw);
        incidentData = {
          title: data.title,
          type: data.type,
          severity: data.impact?.urgency === "critical" ? "P1" : data.impact?.urgency === "high" ? "P2" : "P3",
          description: data.description,
        };
      } catch (e) {
        console.warn("[INCIDENT GEN] AI failed, using mock:", e);
      }
    }

    const incident = await db.incident.create({
      data: {
        companyId: user.company.id,
        title: incidentData.title,
        type: incidentData.type,
        severity: incidentData.severity,
        status: "active",
        description: incidentData.description,
      },
    });

    return NextResponse.json(incident, { status: 201 });
  } catch (err) {
    console.error("[INCIDENTS POST]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
