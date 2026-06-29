import { defineConfig } from "prisma/config";
import path from "node:path";

export default defineConfig({
  earlyAccess: true,
  schema: path.join(__dirname, "prisma/schema.prisma"),
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  },
  migrate: {
    adapter: async () => {
      const { PrismaLibSql } = await import("@prisma/adapter-libsql");
      const { createClient } = await import("@libsql/client");
      const client = createClient({ url: process.env.DATABASE_URL ?? "file:./dev.db" });
      return new PrismaLibSql(client);
    },
  },
});
