import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";

// Recursive helper to flatten the generated JSON repo structure into an array of files
function flattenRepoStructure(node: any, currentPath = ""): { path: string, name: string, language: string, content: string }[] {
  let files: any[] = [];
  for (const [key, value] of Object.entries(node)) {
    const newPath = currentPath ? `${currentPath}/${key}` : key;
    if (typeof value === "string") {
      const ext = key.split('.').pop() || "txt";
      const language = ext === "js" || ext === "jsx" ? "javascript" :
                       ext === "ts" || ext === "tsx" ? "typescript" :
                       ext === "json" ? "json" :
                       ext === "md" ? "markdown" :
                       ext === "html" ? "html" :
                       ext === "css" ? "css" :
                       "plaintext";
      files.push({
        path: newPath,
        name: key,
        language,
        content: value,
      });
    } else if (typeof value === "object" && value !== null) {
      files = files.concat(flattenRepoStructure(value, newPath));
    }
  }
  return files;
}

// Seed realistic project files for a new project
function seedFiles(techStack: Record<string, string[]>) {
  const isReact = techStack?.frontend?.some((t: string) => t.toLowerCase().includes("react")) ?? true;
  const isNode  = techStack?.backend?.some((t: string) => t.toLowerCase().includes("node")) ?? true;

  return [
    {
      path: "src/app/page.tsx",
      name: "page.tsx",
      language: "typescript",
      content: `import React from 'react';

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Welcome</h1>
        <p className="text-gray-600">Your app is running.</p>
      </div>
    </main>
  );
}
`,
    },
    {
      path: "src/lib/auth.ts",
      name: "auth.ts",
      language: "typescript",
      content: `import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        // TODO: validate credentials against database
        if (!credentials?.email || !credentials?.password) return null;
        return null;
      },
    }),
  ],
  session: { strategy: 'jwt' },
  pages: { signIn: '/signin' },
};
`,
    },
    {
      path: "src/lib/db.ts",
      name: "db.ts",
      language: "typescript",
      content: `import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({ log: ['error'] });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
`,
    },
    {
      path: "src/app/api/health/route.ts",
      name: "route.ts",
      language: "typescript",
      content: `import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version ?? '0.1.0',
  });
}
`,
    },
    {
      path: "src/app/api/users/route.ts",
      name: "route.ts",
      language: "typescript",
      content: `import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // TODO: add pagination
  const users = await db.user.findMany({
    select: { id: true, name: true, email: true, createdAt: true },
    take: 50,
  });

  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const body = await req.json();
  
  // TODO: validate with zod
  // TODO: hash password before storing
  
  return NextResponse.json({ message: 'Not implemented' }, { status: 501 });
}
`,
    },
    {
      path: "src/services/payment.ts",
      name: "payment.ts",
      language: "typescript",
      content: `// Payment service — handles Stripe webhook events
// TODO: add idempotency key validation

type WebhookEvent = {
  type: string;
  data: { object: Record<string, unknown> };
};

export async function handleWebhook(event: WebhookEvent) {
  switch (event.type) {
    case 'payment_intent.succeeded':
      await onPaymentSuccess(event.data.object);
      break;
    case 'payment_intent.payment_failed':
      await onPaymentFailed(event.data.object);
      break;
    default:
      console.log('Unhandled event type:', event.type);
  }
}

async function onPaymentSuccess(data: Record<string, unknown>) {
  // TODO: update order status in database
  console.log('Payment succeeded:', data);
}

async function onPaymentFailed(data: Record<string, unknown>) {
  // TODO: notify customer, update order status
  console.log('Payment failed:', data);
}
`,
    },
    {
      path: "prisma/schema.prisma",
      name: "schema.prisma",
      language: "prisma",
      content: `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  password  String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  orders    Order[]
}

model Order {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  amount    Int      // in cents
  status    String   @default("pending")
  createdAt DateTime @default(now())
}
`,
    },
  ];
}

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { companyId: true },
    });
    if (!user?.companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

    let project = await db.project.findFirst({
      where: { companyId: user.companyId },
      include: {
        files: { orderBy: { path: "asc" } },
        sprints: {
          where: { status: "active" },
          include: { tasks: { where: { status: { not: "done" } } } },
          take: 1,
        },
      },
    });

    // Seed files if project has none
    if (project && project.files.length === 0) {
      let files = [];
      try {
        const parsedStructure = project.repoStructure ? JSON.parse(project.repoStructure) : {};
        files = flattenRepoStructure(parsedStructure);
      } catch (e) {
        console.warn("Failed to parse repoStructure", e);
      }
      
      if (files.length === 0) {
        const company = await db.company.findUnique({
          where: { id: user.companyId },
          select: { techStack: true },
        });
        const techStack = company?.techStack ? JSON.parse(company.techStack) : {};
        files = seedFiles(techStack);
      }

      await db.projectFile.createMany({
        data: files.map((f) => ({ ...f, projectId: project!.id })),
      });

      project = await db.project.findFirst({
        where: { companyId: user.companyId },
        include: {
          files: { orderBy: { path: "asc" } },
          sprints: {
            where: { status: "active" },
            include: { tasks: { where: { status: { not: "done" } } } },
            take: 1,
          },
        },
      });
    }

    return NextResponse.json(project);
  } catch (err) {
    console.error("[PROJECT GET]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
