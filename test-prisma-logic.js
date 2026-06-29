import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { createClient } from "@libsql/client";

const libsql = createClient({ url: "file:dev.db" });
const adapter = new PrismaLibSql(libsql);
const db = new PrismaClient({ adapter });

function flattenRepoStructure(node, currentPath = "") {
  let files = [];
  for (const [key, value] of Object.entries(node)) {
    const newPath = currentPath ? `${currentPath}/${key}` : key;
    if (typeof value === "string") {
      const ext = key.split('.').pop() || "txt";
      const language = ext === "js" || ext === "jsx" ? "javascript" :
                       ext === "ts" || ext === "tsx" ? "typescript" :
                       ext === "json" ? "json" :
                       ext === "md" ? "markdown" :
                       ext === "html" ? "html" :
                       ext === "css" ? "css" :
                       "plaintext";
      files.push({
        path: newPath,
        name: key,
        language,
        content: value,
      });
    } else if (typeof value === "object" && value !== null) {
      files = files.concat(flattenRepoStructure(value, newPath));
    }
  }
  return files;
}

async function run() {
  const project = await db.project.findFirst({
    include: { files: true }
  });

  if (!project) return console.log("No project");

  console.log("Found project files:", project.files.length);

  if (project.files.length === 0) {
    let files = [];
    try {
      const parsedStructure = project.repoStructure ? JSON.parse(project.repoStructure) : {};
      files = flattenRepoStructure(parsedStructure);
    } catch (e) {
      console.warn("Failed to parse repoStructure", e);
    }

    console.log("Generated files:", files.length);

    await db.projectFile.createMany({
      data: files.map((f) => ({ ...f, projectId: project.id })),
    });

    console.log("Created many files!");
  }
}

run().catch(console.error).finally(() => db.$disconnect());
