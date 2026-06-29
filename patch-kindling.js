import { createClient } from "@libsql/client";

const mockRepoStructure = {
  "package.json": "{\n  \"name\": \"kindling-core\",\n  \"version\": \"1.0.0\",\n  \"scripts\": {\n    \"dev\": \"next dev\",\n    \"build\": \"next build\",\n    \"start\": \"next start\"\n  },\n  \"dependencies\": {\n    \"next\": \"^14.0.0\",\n    \"react\": \"^18.2.0\",\n    \"react-dom\": \"^18.2.0\",\n    \"tailwindcss\": \"^3.3.0\",\n    \"chart.js\": \"^4.0.0\"\n  }\n}",
  "src": {
    "app": {
      "page.tsx": "import React from 'react';\n\nexport default function Dashboard() {\n  return (\n    <main className=\"p-8\">\n      <h1 className=\"text-3xl font-bold mb-4\">Kindling Dashboard</h1>\n      <div className=\"grid grid-cols-3 gap-4\">\n        <div className=\"p-4 border rounded shadow\">\n          <h3 className=\"font-bold\">Deployment Frequency</h3>\n          <p className=\"text-2xl text-green-500\">+14%</p>\n        </div>\n        <div className=\"p-4 border rounded shadow\">\n          <h3 className=\"font-bold\">Lead Time for Changes</h3>\n          <p className=\"text-2xl text-blue-500\">4.2 hrs</p>\n        </div>\n        <div className=\"p-4 border rounded shadow\">\n          <h3 className=\"font-bold\">Time to Restore Service</h3>\n          <p className=\"text-2xl text-orange-500\">45 mins</p>\n        </div>\n      </div>\n    </main>\n  );\n}",
      "layout.tsx": "import './globals.css';\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang=\"en\">\n      <body>{children}</body>\n    </html>\n  );\n}"
    },
    "lib": {
      "analytics.ts": "export async function getDoraMetrics(teamId: string) {\n  // Fetch metrics from the database\n  return {\n    deploymentFrequency: 'Daily',\n    leadTime: '4.2 hrs',\n    changeFailureRate: '2.1%',\n    timeToRestore: '45 mins'\n  };\n}"
    }
  },
  "docs": {
    "ARCHITECTURE.md": "# Kindling Core Platform\n\nDeveloper Experience Analytics platform capturing DORA metrics, PR cycle times, and developer sentiment."
  }
};

const client = createClient({
  url: "file:dev.db",
});

async function run() {
  const projectId = "cmqvui21x001yt4v8n3kyihpg";

  await client.execute({
    sql: "UPDATE Project SET repoStructure = ? WHERE id = ?",
    args: [JSON.stringify(mockRepoStructure), projectId]
  });

  const del = await client.execute({
    sql: "DELETE FROM ProjectFile WHERE projectId = ?",
    args: [projectId]
  });

  console.log(`Updated project ${projectId}, deleted ${del.rowsAffected} files.`);
}

run().catch(console.error);
