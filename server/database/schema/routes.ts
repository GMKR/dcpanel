import { index, integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
import { dbId, timestamps } from "../utils/columns";
import { services } from "./services";
import type { RouteType } from "../../../shared/types/shared.zod";

export const serviceRoutes = sqliteTable('service_routes', {
  id: dbId,
  serviceId: text().notNull().references(() => services.id, {
    onDelete: 'cascade',
    onUpdate: 'cascade',
  }),
  // Route configuration
  type: text().notNull().$type<RouteType>().default('domain'),
  domain: text(),
  path: text(),
  priority: integer().default(0),

  // TLS/SSL configuration (Let's Encrypt only)
  tlsEnabled: integer({ mode: "boolean" }).default(true),

  // Service target
  targetPort: integer().notNull(),

  // Advanced routing
  stripPrefix: integer({ mode: "boolean" }).default(false),

  ...timestamps,
}, (t) => [
  unique().on(t.domain, t.path),
  index('service_route_service_id_idx').on(t.serviceId),
  index('service_route_domain_idx').on(t.domain),
]);
