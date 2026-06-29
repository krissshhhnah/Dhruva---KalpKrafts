import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { complete, PROMPTS, FAST_MODEL } from "@/lib/ai";

const MOCK_REPLIES = [
  "Good question! For this task, I'd start by creating a dedicated service layer rather than putting the logic directly in the route handler. It'll be easier to test.",
  "That looks solid. One thing — consider adding error boundaries around the async call. Right now if it throws, it'll crash the whole component.",
  "The N+1 query here will bite you under load. Use a `select` with `include` on a single query instead of fetching inside the loop.",
  "Nice approach! Just make sure you validate the input with Zod before it hits the database. Never trust user input directly.",
  "For the auth flow, I'd recommend using `middleware.ts` to protect the routes rather than checking `session` inside each page component.",
  "This implementation is clean. Add a JSDoc comment above the function explaining the `config` parameter — future you will thank you.",
];

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { message, taskTitle, taskDescription, language, fileContent } = await req.json();

    const hasKey =
      process.env.OPENROUTER_API_KEY &&
      !process.env.OPENROUTER_API_KEY.includes("placeholder") &&
      !process.env.OPENROUTER_API_KEY.includes("YOUR_KEY");

    let reply: string;

    if (hasKey) {
      const systemPrompt = PROMPTS.codeAssistant(taskTitle, taskDescription, language, fileContent);
      reply = await complete(message, { model: FAST_MODEL, systemPrompt, temperature: 0.75, maxTokens: 300 });
    } else {
      reply = MOCK_REPLIES[Math.floor(Math.random() * MOCK_REPLIES.length)];
    }

    return NextResponse.json({ reply });
  } catch (err) {
    console.error("[ASSIST]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
