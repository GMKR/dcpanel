import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  dbCredentials: {
    url: process.env.NUXT_DATABASE_URL,
  },
  casing: "snake_case",
  schema: "./server/database/schema",
  out: "./server/database/migrations"
});
