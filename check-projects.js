import { createClient } from "@libsql/client";
const client = createClient({ url: "file:dev.db" });
async function run() {
  const result = await client.execute("SELECT id, name, repoStructure FROM Project");
  console.log(`Found ${result.rows.length} projects`);
  for (const row of result.rows) {
     console.log(row.id, row.name, "RS length:", row.repoStructure ? row.repoStructure.length : 0);
  }
}
run().catch(console.error);
