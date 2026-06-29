import { createClient } from "@libsql/client";

const client = createClient({ url: "file:dev.db" });

function flattenRepoStructure(node, currentPath = "") {
  let files = [];
  for (const [key, value] of Object.entries(node)) {
    const newPath = currentPath ? `${currentPath}/${key}` : key;
    if (typeof value === "string") {
      files.push({ path: newPath });
    } else if (typeof value === "object" && value !== null) {
      files = files.concat(flattenRepoStructure(value, newPath));
    }
  }
  return files;
}

async function run() {
  const result = await client.execute("SELECT repoStructure FROM Project LIMIT 1");
  const rs = result.rows[0].repoStructure;
  console.log("Raw RS:", rs);
  
  let files = [];
  try {
    const parsedStructure = rs ? JSON.parse(rs) : {};
    console.log("Parsed Structure:", parsedStructure);
    files = flattenRepoStructure(parsedStructure);
  } catch (e) {
    console.error("Parse failed", e);
  }
  
  console.log("Flattened files count:", files.length);
  if (files.length > 0) {
    console.log(files);
  }
}
run().catch(console.error);
