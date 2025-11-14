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


export const AppStatusSchema = z.enum([
  "idle",
  "deploying",
  "running",
  "stopping",
  "stopped",
  "failed",
]);
export type AppStatus = z.infer<typeof AppStatusSchema>;
