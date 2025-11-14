import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  dbCredentials: {
    url: `file:${process.env.DATABASE_URL}`,
  },
  casing: "snake_case",
  schema: "./server/database/schema",
  out: "./server/database/migrations"
});
