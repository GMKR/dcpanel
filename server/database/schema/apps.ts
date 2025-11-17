import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { dbId, timestamps } from "../utils/columns";
import type { AppStatus } from "../../../shared/types/shared.zod";


export const apps = sqliteTable('apps', {
  id: dbId,
  name: text().notNull(),
  description: text(),
  status: text().notNull().$type<AppStatus>().default('idle'),
  activeDeploymentHistoryId: text(), // Reference to currently active deployment
  lastDeployedAt: text(),
  lastDeployedHash: text(),
  lastError: text(),
  ...timestamps
})
