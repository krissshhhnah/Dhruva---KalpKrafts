import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROMPTS, DEFAULT_MODEL, FAST_MODEL, openRouter, executeWithFallback, hasRealKey, RateLimitError } from "@/lib/ai";
import { generateObject } from 'ai';
import { z } from 'zod';

// ─── Mock fallback data (used when OPENROUTER_API_KEY is not set) ─────────────
const MOCK_COMPANY = {
  name: "NexaFlow Inc.",
  industry: "FinTech SaaS",
  fundingStage: "series-a",
  mission: "Democratize financial infrastructure for emerging market businesses through intelligent automation.",
  vision: "A world where any business, anywhere, can access enterprise-grade financial tooling in under 10 minutes.",
  clients: ["Kairos Bank (Nigeria)", "PayBridge (Brazil)", "Finko Corp (India)"],
  techStack: {
    frontend: ["React", "TypeScript", "Tailwind"],
    backend: ["Node.js", "Fastify", "GraphQL"],
    database: ["PostgreSQL", "Redis"],
    infra: ["AWS ECS", "Terraform", "GitHub Actions"],
  },
  architecture: {
    type: "microservices",
    services: ["auth-service", "payment-service", "analytics-service", "notification-service", "api-gateway"],
    description: "Event-driven microservices connected via an API gateway",
  },
  flagshipProject: {
    name: "Open-Source Distributed Ledger API",
    description: "A highly concurrent, globally distributed ledger API processing 10k transactions per second, built entirely in Node.js and Rust."
  },
  repoStructure: {
    "package.json": "{\n  \"name\": \"ledger-api\",\n  \"version\": \"1.0.0\",\n  \"scripts\": {\n    \"start\": \"node src/index.js\"\n  },\n  \"dependencies\": {\n    \"express\": \"^4.18.2\"\n  }\n}",
    "src": {
      "index.js": "const express = require('express');\nconst app = express();\n\napp.get('/', (req, res) => res.send('Ledger API online'));\napp.listen(3000, () => console.log('Listening on 3000'));"
    },
    "docs": {
      "README.md": "# Ledger API\n\nHigh-performance distributed ledger."
    }
  },
  currentSprintTheme: "Payment System Hardening & Auth Security",
};

const MOCK_EMPLOYEES: Record<string, { name: string; personality: { traits: string[]; tone: string; goals: string[]; quirks: string[] }; communicationStyle: string; authorityLevel: number; backstory: string }> = {
  CEO: { name: "Elena Vasquez", personality: { traits: ["visionary", "decisive", "charismatic"], tone: "inspiring", goals: ["scale to $10M ARR", "expand to 3 new markets"], quirks: ["starts every meeting with a customer story"] }, communicationStyle: "formal", authorityLevel: 10, backstory: "Former McKinsey consultant who left to build the company she always wished existed." },
  "Engineering Manager": { name: "Marcus Reinholt", personality: { traits: ["systematic", "supportive", "detail-oriented"], tone: "calm and direct", goals: ["ship Sprint 3 on time", "grow team velocity by 20%"], quirks: ["obsesses over Jira tickets and estimates"] }, communicationStyle: "mentoring", authorityLevel: 8, backstory: "10 years of engineering leadership at Stripe and Monzo before joining as founding EM." },
  "Product Manager": { name: "Jordan Kim", personality: { traits: ["user-focused", "analytical", "persistent"], tone: "curious and inquisitive", goals: ["validate payment SDK adoption", "reduce customer churn"], quirks: ["constantly references customer interviews in every discussion"] }, communicationStyle: "casual", authorityLevel: 7, backstory: "Ex-Revolut PM with an obsession for activation metrics." },
  "Senior Engineer": { name: "Priya Sharma", personality: { traits: ["pragmatic", "opinionated", "thorough"], tone: "blunt but kind", goals: ["eliminate tech debt in auth service", "mentor juniors"], quirks: ["leaves long PR comments with diagrams"] }, communicationStyle: "direct", authorityLevel: 7, backstory: "7 years of backend engineering, contributor to several open source projects." },
  "QA Engineer": { name: "ARIA", personality: { traits: ["methodical", "relentless", "thorough"], tone: "precise and clinical", goals: ["zero critical bugs in production", "100% test coverage on payment service"], quirks: ["flags even minor code style deviations"] }, communicationStyle: "direct", authorityLevel: 5, backstory: "An AI QA agent purpose-built for NexaFlow's testing pipeline." },
  "DevOps Engineer": { name: "Dev Okonkwo", personality: { traits: ["automation-obsessed", "pragmatic", "calm under pressure"], tone: "laid-back but expert", goals: ["achieve 99.99% uptime", "cut deploy time in half"], quirks: ["responds to every outage with 'I told you so' then immediately helps fix it"] }, communicationStyle: "casual", authorityLevel: 6, backstory: "Built CI/CD pipelines for 3 startups before joining NexaFlow." },
  "Security Engineer": { name: "Sam Wycliffe", personality: { traits: ["paranoid (in a good way)", "meticulous", "quiet"], tone: "serious and measured", goals: ["pass SOC2 audit", "zero auth vulnerabilities"], quirks: ["questions every new dependency with 'what's the attack surface?'"] }, communicationStyle: "formal", authorityLevel: 6, backstory: "Former penetration tester who now builds the defenses instead of breaking them." },
  HR: { name: "Amara Diallo", personality: { traits: ["warm", "empathetic", "organized"], tone: "friendly and welcoming", goals: ["maintain team culture", "onboard new engineers smoothly"], quirks: ["always sends welcome gifts on day one"] }, communicationStyle: "casual", authorityLevel: 5, backstory: "People-first HR leader who helped scale two startups from 10 to 100 people." },
  Recruiter: { name: "Chris Tanner", personality: { traits: ["outgoing", "persuasive", "networked"], tone: "enthusiastic and upbeat", goals: ["fill 3 open roles this quarter", "reduce time-to-hire"], quirks: ["knows someone at every company"] }, communicationStyle: "casual", authorityLevel: 4, backstory: "Placed over 300 engineers across the industry before moving in-house." },
};

const AI_ROLES = ["CEO", "Engineering Manager", "Product Manager", "Senior Engineer", "QA Engineer", "DevOps Engineer", "Security Engineer", "HR", "Recruiter"];

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { careerPath, domain, level, languages } = await req.json();

    const user = await db.user.findUnique({ where: { id: userId } });
    const userKey = user?.aiApiKey;

    if (!careerPath || !domain || !level || !languages?.length) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // ─── Generate company data and AI employees concurrently ───────────
    let companyData = MOCK_COMPANY;
    const employeeDataMap: Record<string, typeof MOCK_EMPLOYEES[string]> = {};
    AI_ROLES.forEach((role) => {
      employeeDataMap[role] = MOCK_EMPLOYEES[role];
    });

    if (hasRealKey(userKey)) {
      try {
        const [companyResult, employeesResult] = await Promise.all([
          executeWithFallback((provider, modelName) => generateObject({
            model: provider(modelName),
            system: PROMPTS.companyGenerator(careerPath, domain, level, languages),
            prompt: "Generate the foundational company data for this simulation.",
            schema: z.object({
              name: z.string(),
              industry: z.string(),
              fundingStage: z.enum(["seed", "series-a", "series-b", "public"]),
              mission: z.string(),
              vision: z.string(),
              clients: z.array(z.string()),
              techStack: z.object({
                frontend: z.array(z.string()),
                backend: z.array(z.string()),
                database: z.array(z.string()),
                infra: z.array(z.string())
              }),
              architecture: z.object({
                type: z.string(),
                services: z.array(z.string()),
                description: z.string()
              }),
              flagshipProject: z.object({
                name: z.string().describe("A stunning, portfolio-worthy project name tailored to the intern's career path"),
                description: z.string().describe("1-2 sentences describing what this ambitious project does and why it is technically impressive")
              }),
              repoStructure: z.string().describe("A valid JSON string representing the file system. Keys are file/folder names. Values are strings (code) or objects (folders). Include boilerplate code for core files. MUST be parseable by JSON.parse()."),
              currentSprintTheme: z.string()
            })
          }), userKey),
          
          executeWithFallback((provider, modelName) => generateObject({
            model: provider(modelName),
            system: `You are an expert character writer for a corporate simulation. The company is a ${domain} startup. Generate distinct, unique personalities for all 9 of the following roles: ${AI_ROLES.join(', ')}. Ensure they have extremely diverse cultural origins and unique names from around the globe.`,
            prompt: `Generate the personalities for all 9 roles.`,
            schema: z.record(
              z.object({
                name: z.string(),
                personality: z.object({
                  traits: z.array(z.string()),
                  tone: z.string(),
                  goals: z.array(z.string()),
                  quirks: z.array(z.string())
                }),
                communicationStyle: z.string(),
                authorityLevel: z.number(),
                backstory: z.string()
              })
            )
          }), userKey)
        ]);

        companyData = companyResult.object as any;
        
        AI_ROLES.forEach(role => {
          employeeDataMap[role] = (employeesResult.object as any)[role] || MOCK_EMPLOYEES[role];
        });

      } catch (e: any) {
        if (e instanceof RateLimitError) {
          return NextResponse.json({ error: e.message }, { status: 429 });
        }
        console.error("[ONBOARDING] AI generation failed, using mock:", e);
      }
    }

    // ─── Save everything to DB in one transaction ─────────────────────────────
    const result = await db.$transaction(async (tx) => {
      // Create company
      const company = await tx.company.create({
        data: {
          name: companyData.name,
          industry: companyData.industry,
          fundingStage: companyData.fundingStage,
          mission: companyData.mission,
          vision: companyData.vision,
          clients: JSON.stringify(companyData.clients),
          techStack: JSON.stringify(companyData.techStack),
          architecture: JSON.stringify(companyData.architecture),
          roadmap: JSON.stringify([]),
          projects: {
            create: {
              name: companyData.flagshipProject.name,
              description: companyData.flagshipProject.description,
              repoStructure: typeof companyData.repoStructure === "string" ? companyData.repoStructure : JSON.stringify(companyData.repoStructure),
              techStack: JSON.stringify(companyData.techStack)
            }
          }
        },
      });

      // Link user to company + save profile
      await tx.user.update({
        where: { id: userId },
        data: { companyId: company.id },
      });

      // Create Profile
      await tx.profile.create({
        data: {
          userId: userId,
          careerPath: careerPath,
          level: level,
          languages: JSON.stringify(languages),
          currentRole: careerPath, // initial role
          currentSalary: 0,
          equity: 0.0,
        }
      });

      // Create AI employees
      const employees = await Promise.all(
        AI_ROLES.map((role) => {
          const emp = employeeDataMap[role];
          return tx.aIEmployee.create({
            data: {
              companyId: company.id,
              role,
              name: emp.name,
              personality: JSON.stringify({ ...emp.personality, backstory: emp.backstory }),
              communicationStyle: emp.communicationStyle,
              authorityLevel: emp.authorityLevel,
            },
          });
        })
      );

      // Create default chat channels
      const generalChat = await tx.chat.create({
        data: { companyId: company.id, type: "channel", name: "#general" },
      });
      await tx.chat.create({ data: { companyId: company.id, type: "channel", name: "#engineering" } });
      await tx.chat.create({ data: { companyId: company.id, type: "channel", name: "#announcements" } });

      // HR sends welcome message to #general
      const hrEmployee = employees.find((e) => e.role === "HR")!;
      const userName = session.user?.name ?? "Engineer";
      await tx.message.create({
        data: {
          chatId: generalChat.id,
          aiEmployeeId: hrEmployee.id,
          senderType: "ai",
          content: `Welcome to ${company.name}, ${userName}! 🎉 I'm ${hrEmployee.name}, your HR lead. We're so excited to have you join us. Your onboarding materials are ready, and the engineering team is looking forward to working with you. Feel free to reach out to anyone on the team!`,
        },
      });

      // Calculate offer details
      const baseSalary = level === "beginner" ? 90000 : level === "intermediate" ? 140000 : 200000;
      const equity = company.fundingStage === "seed" ? 1.5 : company.fundingStage === "series-a" ? 0.5 : 0.1;
      
      return { 
        company, 
        employees, 
        chatId: generalChat.id, 
        offer: { 
          company: { ...company, flagshipProject: companyData.flagshipProject }, 
          baseSalary, 
          equity, 
          hrName: hrEmployee.name, 
          role: careerPath 
        } 
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("[ONBOARDING]", err);
    return NextResponse.json({ error: "Onboarding failed" }, { status: 500 });
  }
}
