import { createClient } from "@libsql/client";
const client = createClient({ url: "file:dev.db" });
async function run() {
  const result = await client.execute("SELECT COUNT(*) as c FROM ProjectFile");
  console.log("Total files:", result.rows[0].c);
}
run().catch(console.error);
