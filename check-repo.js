import { createClient } from "@libsql/client";

const client = createClient({
  url: "file:dev.db",
});

async function run() {
  const proj = await client.execute("SELECT repoStructure FROM Project LIMIT 1");
  const rs = proj.rows[0].repoStructure;
  console.log("Raw DB string:", rs);
  const parsed1 = JSON.parse(rs);
  console.log("Type of parsed1:", typeof parsed1);
  if (typeof parsed1 === 'string') {
    const parsed2 = JSON.parse(parsed1);
    console.log("Type of parsed2:", typeof parsed2);
  }
}

run().catch(console.error);
