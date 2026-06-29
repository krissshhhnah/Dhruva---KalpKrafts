import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const company = await prisma.company.findFirst({
    include: { projects: true }
  });
  
  if (!company) {
    console.log("No company found");
    return;
  }
  
  console.log("Company:", company.name);
  console.log("Projects:", company.projects.length);
  
  if (company.projects.length > 0) {
    const proj = company.projects[0];
    console.log("Project name:", proj.name);
    console.log("repoStructure length:", proj.repoStructure?.length);
    console.log("repoStructure preview:", proj.repoStructure ? proj.repoStructure.substring(0, 100) : "null");
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
