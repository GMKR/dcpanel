import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { dbId, timestamps } from "../utils/columns";
import type { RegistryType } from "../../../shared/types/shared.zod";

export const dockerRegistries = sqliteTable("docker_registries", {
  id: dbId,
  name: text().notNull(), // User-friendly name (e.g., "Docker Hub", "GitHub Packages")
  registryType: text().notNull().$type<RegistryType>(), // docker_hub, github, aws_ecr, google_gcr, custom
  registryUrl: text().notNull(), // e.g., "registry.hub.docker.com", "ghcr.io"
  username: text(), // Registry username/identifier
  password: text(), // Encrypted password/token
  email: text(), // Optional email for some registries
  isDefault: integer({ mode: "boolean" }).notNull().default(false), // Default registry to use
  ...timestamps,
}, (t) => [
  index("docker_registries_is_default_idx").on(t.isDefault),
]);
