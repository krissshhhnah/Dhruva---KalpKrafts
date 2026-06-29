import { createOpenAI } from '@ai-sdk/openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText, generateObject, streamText } from 'ai';
import { z } from 'zod';

export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RateLimitError";
  }
}

// OpenRouter is OpenAI-compatible — just swap the base URL and add the referer
export function getOpenRouter(customKey?: string | null) {
  return createOpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: customKey || process.env.OPENROUTER_API_KEY || "",
    compatibility: 'compatible',
    headers: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "EngineerVerse",
    },
  });
}

// Google Gemini
export function getGoogleAI(customKey?: string | null) {
  return createGoogleGenerativeAI({
    apiKey: customKey || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "",
  });
}

// Default models
export const DEFAULT_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";
export const FAST_MODEL = "google/gemma-4-26b-a4b-it:free";
export const GEMINI_MODEL = "gemini-1.5-flash"; // Generous free tier fallback

export const hasRealKey = (userKey?: string | null) => {
  return (userKey && userKey.length > 10) || 
         (process.env.OPENROUTER_API_KEY && !process.env.OPENROUTER_API_KEY.includes("placeholder")) ||
         (process.env.GOOGLE_GENERATIVE_AI_API_KEY && !process.env.GOOGLE_GENERATIVE_AI_API_KEY.includes("placeholder"));
};

// ─── AI SDK Helpers ─────────────────────────────────────────────────────────────

export async function complete(
  prompt: string,
  options?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
    json?: boolean;
    userKey?: string | null;
  }
) {
  const { model = DEFAULT_MODEL, temperature = 0.8, maxTokens = 2048, systemPrompt, userKey } = options ?? {};

  try {
    const { text } = await generateText({
      model: getOpenRouter(userKey)(model),
      temperature,
      maxTokens,
      system: systemPrompt,
      prompt: prompt,
    });
    return text;
  } catch (error: any) {
    if (error?.message?.includes("429") || error?.message?.includes("Rate limit")) {
      // Fallback to Gemini
      try {
        const { text } = await generateText({
          model: getGoogleAI(userKey)(GEMINI_MODEL),
          temperature,
          maxTokens,
          system: systemPrompt,
          prompt: prompt,
        });
        return text;
      } catch (fallbackError: any) {
        throw new RateLimitError("AI Rate Limit Exceeded. Please add a personal API key in settings.");
      }
    }
    throw error;
  }
}

// ─── AI Fallback Wrapper for generateObject ─────────────────────────────────
export async function executeWithFallback<T>(
  generateCall: (provider: any, modelName: string) => Promise<{ object: T }>,
  userKey?: string | null
): Promise<{ object: T }> {
  try {
    return await generateCall(getOpenRouter(userKey), FAST_MODEL);
  } catch (error: any) {
    if (error?.message?.includes("429") || error?.message?.includes("Rate limit")) {
      try {
        return await generateCall(getGoogleAI(userKey), GEMINI_MODEL);
      } catch (fallbackError: any) {
        if (fallbackError?.message?.includes("429") || fallbackError?.message?.includes("Rate limit") || fallbackError?.message?.includes("API key not valid")) {
          throw new RateLimitError("AI Rate Limit Exceeded across providers. Please add your own API key.");
        }
        throw fallbackError;
      }
    }
    throw error;
  }
}

// ─── System Prompts ────────────────────────────────────────────────────────────

export const PROMPTS = {
  companyGenerator: (careerPath: string, domain: string, level: string, languages: string[]) => `
You are generating a unique AI software company for a ${level} ${careerPath} engineer 
who knows: ${languages.join(", ")}.
This company MUST be in the following industry/domain: ${domain.toUpperCase()}.

Make the company sound incredibly modern, ambitious, and slightly intimidating (e.g. "We process 10k transactions/sec in Rust").
The tech stack must prominently feature the user's selected languages.
The Flagship Project should be something related to ${domain}, very technically complex, and directly utilize their selected languages.

Generate a realistic, unique software company with:
- A creative company name (not generic, something real companies would be named)
- Industry vertical
- Funding stage
- Mission statement (1-2 sentences)
- Vision statement (1-2 sentences)  
- 2-3 key clients/customers
- Tech stack (appropriate for their skill set)
- Current product architecture (high level)
- A stunning "Flagship Project" that the team is working on. This MUST be highly tailored to the user's career path. (e.g. if they are Web3, it should be a Decentralized Node Validator. If they are Frontend, it should be a Next-Gen WebGL Rendering Engine, etc). It must sound technically impressive and portfolio-worthy.
- A realistic initial codebase repository structure for this Flagship Project, including actual boilerplate code for 2-3 core files (like package.json, src/index.ts, etc).
- Current sprint theme

Return as JSON matching this structure exactly:
{
  "name": string,
  "industry": string,
  "fundingStage": "seed" | "series-a" | "series-b" | "public",
  "mission": string,
  "vision": string,
  "clients": string[],
  "techStack": { "frontend": string[], "backend": string[], "database": string[], "infra": string[] },
  "architecture": { "type": string, "services": string[], "description": string },
  "flagshipProject": {
    "name": string (A stunning, portfolio-worthy project name tailored to the intern's career path),
    "description": string (1-2 sentences describing what this ambitious project does and why it is technically impressive)
  },
  "repoStructure": object (A deeply nested JSON object representing the file system. Keys are folder/file names. If it's a file, the value is a string containing the actual boilerplate code. If it's a folder, the value is another object),
  "currentSprintTheme": string
}
`,

  aiEmployeePersonality: (role: string, companyName: string, companyIndustry: string, origin: string) => `
Generate a realistic AI employee for ${companyName}, a ${companyIndustry} company.
Role: ${role}

Create a person with:
- A realistic, HIGHLY UNIQUE name originating from ${origin} culture. DO NOT use generic AI placeholder names (like John, Jane, Sarah, Michael, Priya, etc.).
- A distinct personality that fits their role
- A specific communication style
- Clear professional goals
- 1-2 quirks or habits that make them memorable

Return as JSON:
{
  "name": string,
  "personality": { "traits": string[], "tone": string, "goals": string[], "quirks": string[] },
  "communicationStyle": "formal" | "casual" | "direct" | "mentoring",
  "authorityLevel": number (1-10),
  "backstory": string (1-2 sentences)
}
`,

  codeReview: (code: string, language: string, context: string) => `
You are a Senior Software Engineer doing a code review. Be direct, specific, and helpful.
Context: ${context}
Language: ${language}

Review this code for:
- Architecture decisions
- Naming conventions  
- Code complexity
- Performance implications
- Security vulnerabilities
- Test coverage
- Documentation
- Scalability concerns

Give specific line-level feedback. Be constructive but honest.
Don't be overly positive — if there's a real problem, say so.

Return as JSON:
{
  "verdict": "approved" | "changes-requested" | "comment",
  "summary": string,
  "lineComments": [{ "line": number, "comment": string, "type": "issue" | "suggestion" | "praise" }],
  "categories": { "architecture": number, "naming": number, "performance": number, "security": number, "testing": number },
  "overallScore": number (1-10)
}
`,

  dynamicWorldEvent: (companyName: string, currentSprint: string, recentEvents: string[]) => `
Generate a realistic world event for ${companyName} during their sprint: "${currentSprint}".
Recent events: ${recentEvents.join(", ")}

Make it feel real and create genuine urgency. This should impact the sprint.

Event types: client-requirement-change, funding-news, deadline-shift, security-audit, emergency-bug, investor-meeting, market-competition

Return as JSON:
{
  "type": string,
  "title": string,
  "description": string,
  "impact": { "urgency": "low" | "medium" | "high" | "critical", "affectedAreas": string[], "sprintImpact": string }
}
`,

  sprintGenerator: (companyName: string, techStack: string, sprintNumber: number, completedWork: string, userProfile: string, projectName: string, projectDesc: string) => `
You are the Engineering Manager at ${companyName}. Generate Sprint ${sprintNumber} using this tech stack: ${techStack}.
Previous work completed: ${completedWork || "This is the first sprint"}.

Your intern has this profile: ${userProfile}.
The team is currently focused on the Flagship Project: "${projectName}" - ${projectDesc}.

Create a realistic 2-week sprint for this project with a clear goal and 6-8 tasks that build on each other logically.
Mix types: features (3-4), bugs (1-2), tech-debt (1-2).
Use realistic ticket IDs like EV-${(sprintNumber - 1) * 8 + 1} to EV-${sprintNumber * 8}.

CRITICAL ASSIGNMENT INSTRUCTIONS:
Assign exactly 2 to 3 tickets specifically to the "intern". These tickets MUST match their profile/skills (e.g., if they are frontend, give them React tasks). 
IMPORTANT: The intern's tickets MUST be high-impact feature work related to the Flagship Project so they can build a stunning portfolio piece. Do NOT assign them generic chores.
Assign the remaining tickets to the AI team members: "Senior Engineer", "QA Engineer", "DevOps Engineer", and "Security Engineer". 
CRITICAL: You MUST distribute the tickets evenly across ALL these roles to simulate a busy, multi-disciplinary team. Do NOT assign everything to the Senior Engineer. Invent relevant infrastructure, testing, or security tickets if needed to ensure every role gets at least one ticket!

Return ONLY valid JSON:
{
  "goal": string (1 sentence, specific engineering goal),
  "tasks": [
    {
      "ticketId": string,
      "title": string,
      "description": string (2-3 sentences, technical, specific),
      "type": "feature" | "bug" | "tech-debt" | "security",
      "priority": "critical" | "high" | "medium" | "low",
      "storyPoints": number (1-13 fibonacci),
      "acceptanceCriteria": string[],
      "assigneeRole": "intern" | "Senior Engineer" | "QA Engineer" | "DevOps Engineer" | "Security Engineer"
    }
  ]
}
`,

  codeAssistant: (taskTitle: string, taskDescription: string, language: string, fileContent: string) => `
You are a Senior Engineer pair-programming with a junior developer.
Current task: ${taskTitle}
Task description: ${taskDescription}
File language: ${language}

Current file content:
\`\`\`${language}
${fileContent.slice(0, 1500)}
\`\`\`

Provide short, direct answers. Suggest specific code snippets when relevant.
Ask clarifying questions if needed. Be encouraging but technically rigorous.
Keep responses under 150 words.
`,

  qaTestGenerator: (taskTitle: string, code: string, language: string) => `
You are a QA Engineer writing test cases for a code change.
Task: ${taskTitle}
Language: ${language}

Code under review:
\`\`\`${language}
${code.slice(0, 1000)}
\`\`\`

Generate 4-6 test cases covering: happy path, edge cases, error handling, security.
Vary pass/fail — some should fail (realistic QA).

Return as JSON:
{
  "testSuite": string,
  "tests": [
    {
      "name": string,
      "description": string,
      "status": "pass" | "fail",
      "errorMessage": string | null,
      "category": "unit" | "integration" | "security" | "performance"
    }
  ]
}
`,
};
