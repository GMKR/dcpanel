import { relations } from "drizzle-orm";
import { apps } from "./apps";
import { serviceDependencies, serviceEnvVars, serviceNetworks, servicePorts, serviceVolumes, services } from "./services";
import { serviceRoutes } from "./routes";
import { secrets } from "./secrets";
import { deploymentHistory } from "./deployments";

export const appRelations = relations(apps, ({ many, one }) => ({
  services: many(services),
  secrets: many(secrets),
  deploymentHistory: many(deploymentHistory),
  activeDeployment: one(deploymentHistory, {
    fields: [apps.activeDeploymentHistoryId],
    references: [deploymentHistory.id],
  }),
}))

export const serviceRelations = relations(services, ({ many, one }) => ({
  app: one(apps, {
    fields: [services.appId],
    references: [apps.id],
  }),
  ports: many(servicePorts),
  volumes: many(serviceVolumes),
  envVars: many(serviceEnvVars),
  networks: many(serviceNetworks),
  routes: many(serviceRoutes),
  dependencies: many(serviceDependencies, {
    relationName: 'master',
  }),
  dependencyServices: many(serviceDependencies, {
    relationName: 'slave',
  }),
}))

export const servicePortRelations = relations(servicePorts, ({ one }) => ({
  service: one(services, {
    fields: [servicePorts.serviceId],
    references: [services.id],
  }),
}))

export const serviceVolumeRelations = relations(serviceVolumes, ({ one }) => ({
  service: one(services, {
    fields: [serviceVolumes.serviceId],
    references: [services.id],
  }),
}))

export const serviceEnvVarRelations = relations(serviceEnvVars, ({ one }) => ({
  service: one(services, {
    fields: [serviceEnvVars.serviceId],
    references: [services.id],
  }),
}))

export const serviceNetworkRelations = relations(serviceNetworks, ({ one }) => ({
  service: one(services, {
    fields: [serviceNetworks.serviceId],
    references: [services.id],
  }),
}))


export const serviceDependencyRelations = relations(serviceDependencies, ({ one }) => ({
  service: one(services, {
    fields: [serviceDependencies.serviceId],
    references: [services.id],
    relationName: 'master',
  }),
  dependencyService: one(services, {
    fields: [serviceDependencies.dependencyServiceId],
    references: [services.id],
    relationName: 'slave',
  }),
}))

export const serviceRouteRelations = relations(serviceRoutes, ({ one }) => ({
  service: one(services, {
    fields: [serviceRoutes.serviceId],
    references: [services.id],
  }),
}))

export const secretRelations = relations(secrets, ({ one }) => ({
  app: one(apps, {
    fields: [secrets.appId],
    references: [apps.id],
  }),
}))

export const deploymentHistoryRelations = relations(deploymentHistory, ({ one }) => ({
  app: one(apps, {
    fields: [deploymentHistory.appId],
    references: [apps.id],
  }),
  rollbackFrom: one(deploymentHistory, {
    fields: [deploymentHistory.rollbackFromId],
    references: [deploymentHistory.id],
  }),
}))

