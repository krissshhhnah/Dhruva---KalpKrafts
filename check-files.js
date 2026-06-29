import { createClient } from "@libsql/client";

const client = createClient({
  url: "file:dev.db",
});

async function run() {
  const proj = await client.execute("SELECT id, name, repoStructure FROM Project LIMIT 1");
  if (proj.rows.length === 0) {
    console.log("No project");
    return;
  }
  const projectId = proj.rows[0].id;
  console.log("Project:", proj.rows[0].name);

  const files = await client.execute({
    sql: "SELECT path, name, language FROM ProjectFile WHERE projectId = ?",
    args: [projectId]
  });

  console.log("Files:", files.rows);
}

run().catch(console.error);
