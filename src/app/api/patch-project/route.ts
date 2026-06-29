import { NextResponse } from "next/server";
import { db } from "@/lib/db";

const mockRepoStructure = {
  "package.json": "{\n  \"name\": \"ledger-api\",\n  \"version\": \"1.0.0\",\n  \"scripts\": {\n    \"start\": \"node src/index.js\"\n  },\n  \"dependencies\": {\n    \"express\": \"^4.18.2\"\n  }\n}",
  "src": {
    "index.js": "const express = require('express');\nconst app = express();\n\napp.get('/', (req, res) => res.send('Ledger API online'));\napp.listen(3000, () => console.log('Listening on 3000'));"
  },
  "docs": {
    "README.md": "# Ledger API\n\nHigh-performance distributed ledger."
  }
};

export async function GET() {
  const company = await db.company.findFirst({
    include: { projects: true }
  });
  
  if (!company || company.projects.length === 0) {
    return NextResponse.json({ error: "No company/project found" });
  }
  
  const proj = company.projects[0];

  await db.project.update({
    where: { id: proj.id },
    data: { repoStructure: JSON.stringify(mockRepoStructure) }
  });

  const deleted = await db.projectFile.deleteMany({
    where: { projectId: proj.id }
  });

  return NextResponse.json({ success: true, deleted: deleted.count });
}
