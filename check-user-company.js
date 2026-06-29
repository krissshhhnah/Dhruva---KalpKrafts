import { createClient } from "@libsql/client";

const client = createClient({ url: "file:dev.db" });

async function run() {
  const result = await client.execute("SELECT id, name, industry FROM Company WHERE id = (SELECT companyId FROM Project WHERE id = 'cmqvui21x001yt4v8n3kyihpg')");
  console.log("Company:", result.rows);
  
  const proj = await client.execute("SELECT name, description FROM Project WHERE id = 'cmqvui21x001yt4v8n3kyihpg'");
  console.log("Project:", proj.rows);
}
run().catch(console.error);
