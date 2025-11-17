import * as z from 'zod';

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(10),
  search: z.string().optional(),
});
export type PaginationQuery = z.input<typeof PaginationQuerySchema>;

export const ContainerRestartPolicySchema = z.enum([
  "no",
  "always",
  "on-failure",
  "unless-stopped",
]);
export type ContainerRestartPolicy = z.infer<typeof ContainerRestartPolicySchema>;

export const ContainerLimitsSchema = z.object({
  memory: z.number().int().positive(),
  cpu: z.number().int().positive(),
});
export type ContainerLimits = z.infer<typeof ContainerLimitsSchema>;

export const ContainerHealthCheckSchema = z.object({
  text: z.string(),
  interval: z.number().int().positive(),
  timeout: z.number().int().positive(),
  retries: z.number().int().positive(),
});
export type ContainerHealthCheck = z.infer<typeof ContainerHealthCheckSchema>;


export const ContainerPortProtocolSchema = z.enum([
  "tcp",
  "udp",
]);
export type ContainerPortProtocol = z.infer<typeof ContainerPortProtocolSchema>;


export const ContainerVolumeTypeSchema = z.enum([
  "bind",
  "volume",
  "tmpfs",
]);
export type ContainerVolumeType = z.infer<typeof ContainerVolumeTypeSchema>;


export const ContainerDependencyConditionSchema = z.enum([
  "service_started",
  "service_healthy",
  "service_completed_successfully",
]);
export type ContainerDependencyCondition = z.infer<typeof ContainerDependencyConditionSchema>;


export const ContainerPullPolicySchema = z.enum([
  "always",
  "never",
  "missing",
  "if_not_present",
]);
export type ContainerPullPolicy = z.infer<typeof ContainerPullPolicySchema>;


export const AppStatusSchema = z.enum([
  "idle",
  "deploying",
  "running",
  "stopping",
  "stopped",
  "failed",
]);
export type AppStatus = z.infer<typeof AppStatusSchema>;


export const RouteTypeSchema = z.enum([
  "domain",
  "path",
]);
export type RouteType = z.infer<typeof RouteTypeSchema>;


// Service route schemas
export const ServiceRouteCreateBodySchema = z.object({
  type: RouteTypeSchema.default('domain'),
  domain: z.string().optional(),
  path: z.string().optional(),
  priority: z.coerce.number().int().default(0),
  tlsEnabled: z.boolean().default(true),
  targetPort: z.coerce.number().int().min(1).max(65535),
  stripPrefix: z.boolean().default(false),
}).refine((data) => {
  return data.domain || data.path;
}, {
  message: "Either domain or path must be specified",
  path: ["domain"],
});
export type ServiceRouteCreateBody = z.infer<typeof ServiceRouteCreateBodySchema>;


export const ServiceRouteUpdateBodySchema = z.object({
  type: RouteTypeSchema.optional(),
  domain: z.string().optional(),
  path: z.string().optional(),
  priority: z.coerce.number().int().optional(),
  tlsEnabled: z.boolean().optional(),
  targetPort: z.coerce.number().int().min(1).max(65535).optional(),
  stripPrefix: z.boolean().optional(),
});
export type ServiceRouteUpdateBody = z.infer<typeof ServiceRouteUpdateBodySchema>;


export const ServiceRouteListQuerySchema = PaginationQuerySchema.extend({
  serviceId: z.string().optional(),
});
export type ServiceRouteListQuery = z.infer<typeof ServiceRouteListQuerySchema>;


export const AuthSignInBodySchema = z.object({
  username: z.string(),
  password: z.string(),
});
export type AuthSignInBody = z.infer<typeof AuthSignInBodySchema>;


// Deployment History Schemas
export const DeploymentHistoryStatusSchema = z.enum([
  "PENDING",
  "BUILDING",
  "DEPLOYING",
  "ACTIVE",
  "ROLLED_BACK",
  "FAILED",
]);
export type DeploymentHistoryStatus = z.infer<typeof DeploymentHistoryStatusSchema>;

export const SecretReferenceSchema = z.object({
  key: z.string(),
  secretId: z.string(),
  version: z.number().int().positive(),
});
export type SecretReference = z.infer<typeof SecretReferenceSchema>;

export const DeploymentConfigSnapshotSchema = z.object({
  app: z.object({
    name: z.string(),
    image: z.string(),
    command: z.string().optional(),
    workingDir: z.string().optional(),
  }),
  environment: z.record(z.string(), z.string()).optional(), // Non-secret env vars only
  secrets: z.array(SecretReferenceSchema).optional(),
  resources: ContainerLimitsSchema.optional(),
  healthCheck: ContainerHealthCheckSchema.optional(),
  ports: z.array(z.object({
    containerPort: z.number().int().min(1).max(65535),
    hostPort: z.number().int().min(1).max(65535).optional(),
    protocol: ContainerPortProtocolSchema,
  })).optional(),
  volumes: z.array(z.object({
    name: z.string(),
    type: ContainerVolumeTypeSchema,
    source: z.string().optional(),
    target: z.string(),
    readOnly: z.boolean().optional(),
  })).optional(),
  networks: z.array(z.object({
    name: z.string(),
  })).optional(),
  routes: z.array(z.object({
    type: RouteTypeSchema,
    domain: z.string().optional(),
    path: z.string().optional(),
    priority: z.number().int(),
    tlsEnabled: z.boolean(),
    targetPort: z.number().int().min(1).max(65535),
    stripPrefix: z.boolean(),
  })).optional(),
  dependencies: z.array(z.object({
    serviceName: z.string(),
    condition: ContainerDependencyConditionSchema,
  })).optional(),
  restartPolicy: ContainerRestartPolicySchema,
});
export type DeploymentConfigSnapshot = z.infer<typeof DeploymentConfigSnapshotSchema>;


// Secret Schemas
export const SecretCreateBodySchema = z.object({
  key: z.string().min(1, "Key is required").max(255),
  value: z.string().min(1, "Value is required"),
});
export type SecretCreateBody = z.infer<typeof SecretCreateBodySchema>;

export const SecretUpdateBodySchema = z.object({
  value: z.string().min(1, "Value is required"),
});
export type SecretUpdateBody = z.infer<typeof SecretUpdateBodySchema>;

export const SecretListQuerySchema = PaginationQuerySchema.extend({
  appId: z.string(),
});
export type SecretListQuery = z.infer<typeof SecretListQuerySchema>;


// Deployment History Query Schemas
export const DeploymentHistoryListQuerySchema = PaginationQuerySchema.extend({
  appId: z.string(),
  status: DeploymentHistoryStatusSchema.optional(),
});
export type DeploymentHistoryListQuery = z.infer<typeof DeploymentHistoryListQuerySchema>;

export const DeploymentRollbackBodySchema = z.object({
  targetVersionId: z.string(),
});
export type DeploymentRollbackBody = z.infer<typeof DeploymentRollbackBodySchema>;


// Registry Type Schema
export const RegistryTypeSchema = z.enum([
  "docker_hub",
  "github",
  "aws_ecr",
  "google_gcr",
  "azure_acr",
  "custom",
]);
export type RegistryType = z.infer<typeof RegistryTypeSchema>;


// Registry Schemas
export const RegistryCreateBodySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  registryType: RegistryTypeSchema,
  registryUrl: z.string().min(1, "Registry URL is required").max(255),
  username: z.string().optional(),
  password: z.string().optional(),
  email: z.string().optional(),
  isDefault: z.boolean().default(false),
});
export type RegistryCreateBody = z.infer<typeof RegistryCreateBodySchema>;

export const RegistryUpdateBodySchema = z.object({
  name: z.string().min(1, "Name is required").max(100).optional(),
  registryType: RegistryTypeSchema.optional(),
  registryUrl: z.string().min(1, "Registry URL is required").max(255).optional(),
  username: z.string().optional(),
  password: z.string().optional(),
  email: z.string().optional(),
  isDefault: z.boolean().optional(),
});
export type RegistryUpdateBody = z.infer<typeof RegistryUpdateBodySchema>;

export const RegistryListQuerySchema = PaginationQuerySchema.extend({
  registryType: RegistryTypeSchema.optional(),
});
export type RegistryListQuery = z.infer<typeof RegistryListQuerySchema>;
