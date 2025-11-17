import { index, integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
import { dbId, timestamps } from "../utils/columns";
import { apps } from "./apps";
import { dockerRegistries } from "./registries";
import type { ContainerDependencyCondition, ContainerHealthCheck, ContainerLimits, ContainerPortProtocol, ContainerPullPolicy, ContainerRestartPolicy, ContainerVolumeType } from "../../../shared/types/shared.zod";


export const services = sqliteTable('services', {
  id: dbId,
  appId: text().notNull().references(() => apps.id, {
    onDelete: 'cascade',
    onUpdate: 'cascade',
  }),
  name: text().notNull(),
  description: text(),
  image: text(),
  registryId: text().references(() => dockerRegistries.id, {
    onDelete: 'set null',
    onUpdate: 'cascade',
  }),
  pullPolicy: text().notNull().$type<ContainerPullPolicy>().default('missing'),
  restartPolicy: text().notNull().$type<ContainerRestartPolicy>().default('on-failure'),
  command: text(),
  limits: text({ mode: "json" }).$type<ContainerLimits>(),
  healthCheck: text({ mode: "json" }).$type<ContainerHealthCheck>(),
  ...timestamps,
}, (t) => [
  unique().on(t.appId, t.name),
  index('service_app_id_idx').on(t.appId),
  index('service_registry_id_idx').on(t.registryId),
])


export const servicePorts = sqliteTable('service_ports', {
  id: dbId,
  serviceId: text().notNull().references(() => services.id, {
    onDelete: 'cascade',
    onUpdate: 'cascade',
  }),
  containerPort: integer().notNull(),
  hostPort: integer(),
  protocol: text().notNull().$type<ContainerPortProtocol>().default('tcp'),
  ...timestamps,
}, (t) => [
  unique().on(t.serviceId, t.containerPort),
  index('service_port_service_id_idx').on(t.serviceId),
])


export const serviceVolumes = sqliteTable('service_volumes', {
  id: dbId,
  serviceId: text().notNull().references(() => services.id, {
    onDelete: 'cascade',
    onUpdate: 'cascade',
  }),
  name: text().notNull(),
  type: text().notNull().$type<ContainerVolumeType>().default('volume'),
  source: text(),
  target: text().notNull(),
  readOnly: integer({ mode: "boolean" }).default(false),
  ...timestamps,
}, (t) => [
  index('service_volume_service_id_idx').on(t.serviceId),
])


export const serviceEnvVars = sqliteTable('service_env_vars', {
  id: dbId,
  serviceId: text().notNull().references(() => services.id, {
    onDelete: 'cascade',
    onUpdate: 'cascade',
  }),
  key: text().notNull(),
  value: text().notNull(),
  isSecret: integer({ mode: "boolean" }).default(false),
  ...timestamps,
}, (t) => [
  unique().on(t.serviceId, t.key),
  index('service_env_vars_service_id_idx').on(t.serviceId),
])


export const serviceNetworks = sqliteTable('service_networks', {
  id: dbId,
  serviceId: text().notNull().references(() => services.id, {
    onDelete: 'cascade',
    onUpdate: 'cascade',
  }),
  networkName: text().notNull(),
  ...timestamps,
}, (t) => [
  unique().on(t.serviceId, t.networkName),
  index('service_network_service_id_idx').on(t.serviceId),
])


export const serviceDependencies = sqliteTable('service_dependencies', {
  id: dbId,
  serviceId: text().notNull().references(() => services.id, {
    onDelete: 'cascade',
    onUpdate: 'cascade',
  }),
  dependencyServiceId: text().notNull().references(() => services.id, {
    onDelete: 'cascade',
    onUpdate: 'cascade',
  }),
  condition: text().$type<ContainerDependencyCondition>().default('service_started'),
}, (t) => [
  unique().on(t.serviceId, t.dependencyServiceId),
  index('service_dependency_service_id_idx').on(t.serviceId),
])
