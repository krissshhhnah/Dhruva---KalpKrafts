import { createClient } from "@libsql/client";

const mockRepoStructure = {
  "package.json": "{\n  \"name\": \"ledger-api\",\n  \"version\": \"1.0.0\",\n  \"scripts\": {\n    \"start\": \"node src/index.js\"\n  },\n  \"dependencies\": {\n    \"express\": \"^4.18.2\"\n  }\n}",
  "src": {
    "index.js": "const express = require('express');\nconst app = express();\n\napp.get('/', (req, res) => res.send('Ledger API online'));\napp.listen(3000, () => console.log('Listening on 3000'));"
  },
  "docs": {
    "README.md": "# Ledger API\n\nHigh-performance distributed ledger."
  }
};

const client = createClient({
  url: "file:dev.db",
});

async function run() {
  // Find project
  const result = await client.execute("SELECT id FROM Project LIMIT 1");
  if (result.rows.length === 0) {
    console.log("No project found");
    return;
  }
  const projectId = result.rows[0].id;

  // Update repo structure
  await client.execute({
    sql: "UPDATE Project SET repoStructure = ? WHERE id = ?",
    args: [JSON.stringify(mockRepoStructure), projectId]
  });

  // Delete project files
  const del = await client.execute({
    sql: "DELETE FROM ProjectFile WHERE projectId = ?",
    args: [projectId]
  });

  console.log(`Updated project ${projectId}, deleted ${del.rowsAffected} files.`);
}

run().catch(console.error);
