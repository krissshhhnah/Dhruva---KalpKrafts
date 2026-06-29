import { createClient } from "@libsql/client";
const client = createClient({ url: "file:dev.db" });
async function run() {
  const result = await client.execute("SELECT name FROM ProjectFile");
  console.log(result.rows);
}
run().catch(console.error);
