import { index, integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
import { dbId, timestamps } from "../utils/columns";
import { apps } from "./apps";

export const secrets = sqliteTable("secrets", {
  id: dbId,
  appId: text().notNull().references(() => apps.id, {
    onDelete: "cascade",
    onUpdate: "cascade",
  }),
  key: text().notNull(),
  value: text().notNull(), // Encrypted value
  version: integer().notNull().default(1),
  ...timestamps,
}, (t) => [
  unique().on(t.appId, t.key),
  index("secret_app_id_idx").on(t.appId),
]);

export const secretVersions = sqliteTable("secret_versions", {
  id: dbId,
  secretId: text().notNull().references(() => secrets.id, {
    onDelete: "cascade",
    onUpdate: "cascade",
  }),
  value: text().notNull(), // Encrypted value
  version: integer().notNull(),
  ...timestamps,
}, (t) => [
  unique().on(t.secretId, t.version),
  index("secret_version_secret_id_idx").on(t.secretId),
]);
