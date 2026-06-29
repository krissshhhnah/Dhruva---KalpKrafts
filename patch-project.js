import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const mockRepoStructure = {
  "package.json": "{\n  \"name\": \"ledger-api\",\n  \"version\": \"1.0.0\",\n  \"scripts\": {\n    \"start\": \"node src/index.js\"\n  },\n  \"dependencies\": {\n    \"express\": \"^4.18.2\"\n  }\n}",
  "src": {
    "index.js": "const express = require('express');\nconst app = express();\n\napp.get('/', (req, res) => res.send('Ledger API online'));\napp.listen(3000, () => console.log('Listening on 3000'));"
  },
  "docs": {
    "README.md": "# Ledger API\n\nHigh-performance distributed ledger."
  }
};

async function main() {
  const company = await prisma.company.findFirst({
    include: { projects: true }
  });
  
  if (!company || company.projects.length === 0) {
    console.log("No company/project found");
    return;
  }
  
  const proj = company.projects[0];
  console.log("Found project:", proj.name);

  // Update repo structure
  await prisma.project.update({
    where: { id: proj.id },
    data: { repoStructure: JSON.stringify(mockRepoStructure) }
  });

  // Delete old files
  const deleted = await prisma.projectFile.deleteMany({
    where: { projectId: proj.id }
  });

  console.log(`Updated repo structure and deleted ${deleted.count} old files.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
