import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { dbId, timestamps } from "../utils/columns";
import { apps } from "./apps";
import type { DeploymentConfigSnapshot, DeploymentHistoryStatus } from "../../../shared/types/shared.zod";

export const deploymentHistory = sqliteTable("deployment_history", {
  id: dbId,
  appId: text().notNull().references(() => apps.id, {
    onDelete: "cascade",
    onUpdate: "cascade",
  }),
  version: integer().notNull(), // Sequential: 1, 2, 3...

  // Core deployment data
  configSnapshot: text({ mode: "json" }).notNull().$type<DeploymentConfigSnapshot>(),
  deploymentHash: text().notNull(), // SHA-256 of configSnapshot
  dockerfile: text().notNull(), // Generated Dockerfile content

  // Deployment metadata
  dockerImage: text(), // e.g., "registry/app:a1b2c3d4"
  status: text().notNull().$type<DeploymentHistoryStatus>().default("PENDING"),

  // Rollback tracking
  rollbackFromId: text(),

  // Audit trail
  deployedAt: integer({ mode: "timestamp_ms" }),

  // Additional metadata (logs, errors, etc.)
  metadata: text({ mode: "json" }).$type<Record<string, unknown>>(),

  ...timestamps,
}, (t) => [
  index("deployment_history_app_id_idx").on(t.appId),
  index("deployment_history_hash_idx").on(t.deploymentHash),
  index("deployment_history_status_idx").on(t.status),
]);
