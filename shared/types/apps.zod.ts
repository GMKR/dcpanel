import { z } from "zod";
import { ContainerHealthCheckSchema, ContainerLimitsSchema, ContainerPortProtocolSchema, ContainerPullPolicySchema, ContainerRestartPolicySchema, ContainerVolumeTypeSchema  } from "./shared.zod";

export const AppCreateBodySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});
export type AppCreateBody = z.infer<typeof AppCreateBodySchema>;

export const AppUpdateBodySchema = AppCreateBodySchema.partial();
export type AppUpdateBody = z.infer<typeof AppUpdateBodySchema>;

export const AppParamsSchema = z.object({
  appId: z.uuidv7(),
});
export type AppParams = z.infer<typeof AppParamsSchema>;

export const ServiceParamsSchema = AppParamsSchema.extend({
  serviceId: z.uuidv7(),
});
export type ServiceParams = z.infer<typeof ServiceParamsSchema>;

// Schema for service ports
const ServicePortSchema = z.object({
  id: z.uuidv7().optional(),
  containerPort: z.number().int().min(1).max(65535),
  hostPort: z.number().int().min(1).max(65535).optional(),
  protocol: ContainerPortProtocolSchema.optional(),
});

// Schema for service volumes
const ServiceVolumeSchema = z.object({
  id: z.uuidv7().optional(),
  name: z.string(),
  type: ContainerVolumeTypeSchema.optional(),
  source: z.string().optional(),
  target: z.string(),
  readOnly: z.boolean().default(false),
});

// Schema for service environment variables
const ServiceEnvVarSchema = z.object({
  id: z.uuidv7().optional(),
  key: z.string(),
  value: z.string(),
  isSecret: z.boolean().default(false),
});

// Schema for service networks
const ServiceNetworkSchema = z.object({
  id: z.uuidv7().optional(),
  networkName: z.string(),
});

// Schema for service dependencies
const ServiceDependencySchema = z.object({
  id: z.uuidv7().optional(),
  dependencyServiceId: z.uuidv7(),
  condition: z.enum(["service_started", "service_healthy", "service_completed_successfully"]),
});

// Service creation - just name and description (configuration is done separately)
export const ServiceCreateBodySchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});
export type ServiceCreateBody = z.infer<typeof ServiceCreateBodySchema>;

// Service configuration - all fields except name (which is set during creation)
export const ServiceConfigureBodySchema = z.object({
  name: z.string().min(1, "Name is required"),
  image: z.string().min(1, "Image is required"),
  registryId: z.string().optional(),
  pullPolicy: ContainerPullPolicySchema.optional(),
  restartPolicy: ContainerRestartPolicySchema.optional(),
  command: z.string().optional(),
  ports: z.array(ServicePortSchema).optional(),
  volumes: z.array(ServiceVolumeSchema).optional(),
  envVars: z.array(ServiceEnvVarSchema).optional(),
  networks: z.array(ServiceNetworkSchema).optional(),
  dependencies: z.array(ServiceDependencySchema).optional(),
  limits: ContainerLimitsSchema.optional(),
  healthCheck: ContainerHealthCheckSchema.optional(),
});
export type ServiceConfigureBody = z.infer<typeof ServiceConfigureBodySchema>;

export const ServiceUpdateBodySchema = ServiceConfigureBodySchema.partial();
export type ServiceUpdateBody = z.infer<typeof ServiceUpdateBodySchema>;

export const ServiceRouteParamsSchema = ServiceParamsSchema.extend({
  routeId: z.uuidv7(),
});
export type ServiceRouteParams = z.infer<typeof ServiceRouteParamsSchema>;

export const SecretParamsSchema = AppParamsSchema.extend({
  secretId: z.uuidv7(),
});
export type SecretParams = z.infer<typeof SecretParamsSchema>;


export const DeploymentParamsSchema = AppParamsSchema.extend({
  deploymentId: z.uuidv7(),
});
export type DeploymentParams = z.infer<typeof DeploymentParamsSchema>;
