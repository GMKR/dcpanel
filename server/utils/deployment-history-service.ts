import { and, desc, eq } from "drizzle-orm";
import stringify from "safe-stable-stringify";
import { createHash } from "node:crypto";

/**
 * Convert AppWithServices to DeploymentConfigSnapshot, separating secrets
 */
export async function appToConfigSnapshot(
  app: AppWithServices,
): Promise<DeploymentConfigSnapshot> {
  // Collect all environment variables from all services
  const allEnvVars: Record<string, string> = {};
  const secrets: Array<{ key: string; secretId: string; version: number }> = [];

  for (const service of app.services) {
    for (const envVar of service.envVars) {
      if (envVar.isSecret) {
        // Get or create secret
        const secret = await db.query.secrets.findFirst({
          where: and(
            eq(tables.secrets.appId, app.id),
            eq(tables.secrets.key, envVar.key),
          ),
        });

        if (!secret) {
          // Create new secret if it doesn't exist
          const encrypted = encryptSecret(envVar.value);
          const newSecrets = await db
            .insert(tables.secrets)
            .values({
              appId: app.id,
              key: envVar.key,
              value: encrypted,
              version: 1,
            })
            .returning();

          const newSecret = newSecrets[0];
          if (newSecret) {
            secrets.push({
              key: envVar.key,
              secretId: newSecret.id,
              version: newSecret.version,
            });
          }
        } else {
          secrets.push({
            key: envVar.key,
            secretId: secret.id,
            version: secret.version,
          });
        }
      } else {
        allEnvVars[envVar.key] = envVar.value;
      }
    }
  }

  // For now, we'll use the first service's configuration
  // In a real scenario, you might want to handle multi-service apps differently
  const primaryService = app.services[0];

  return {
    app: {
      name: app.name,
      image: primaryService?.image || "alpine:latest",
      command: primaryService?.command || undefined,
      workingDir: undefined,
    },
    environment: allEnvVars,
    secrets: secrets.length > 0 ? secrets : undefined,
    resources: primaryService?.limits
      ? {
          memory: primaryService.limits.memory,
          cpu: primaryService.limits.cpu,
        }
      : undefined,
    healthCheck: primaryService?.healthCheck
      ? {
          text: primaryService.healthCheck.text,
          interval: primaryService.healthCheck.interval,
          timeout: primaryService.healthCheck.timeout,
          retries: primaryService.healthCheck.retries,
        }
      : undefined,
    ports: primaryService?.ports.map(p => ({
      containerPort: p.containerPort,
      hostPort: p.hostPort || undefined,
      protocol: p.protocol,
    })),
    volumes: primaryService?.volumes.map(v => ({
      name: v.name,
      type: v.type,
      source: v.source || undefined,
      target: v.target,
      readOnly: v.readOnly || undefined,
    })),
    networks: primaryService?.networks.map(n => ({
      name: n.networkName,
    })),
    routes: primaryService?.routes.map(r => ({
      type: r.type,
      domain: r.domain || undefined,
      path: r.path || undefined,
      priority: r.priority ?? 0,
      tlsEnabled: r.tlsEnabled ?? true,
      targetPort: r.targetPort,
      stripPrefix: r.stripPrefix ?? false,
    })),
    dependencies: primaryService?.dependencies.map(d => ({
      serviceName: d.dependencyServiceId, // This should ideally be service name, not ID
      condition: d.condition ?? "service_started",
    })),
    restartPolicy: primaryService?.restartPolicy || "on-failure",
  };
}

/**
 * Create a new deployment version for an app
 */
export async function createDeploymentVersion(
  app: AppWithServices,
): Promise<{
  deploymentHistory: typeof tables.deploymentHistory.$inferSelect;
  configSnapshot: DeploymentConfigSnapshot;
}> {
  // Convert app config to snapshot
  const configSnapshot = await appToConfigSnapshot(app);

  // Generate deployment hash using stable JSON
  const stableJson = stringify(configSnapshot) || "";
  const deploymentHash = createHash("sha256").update(stableJson, "utf-8").digest("hex");

  // Check if this exact config was already deployed
  const existingVersion = await db.query.deploymentHistory.findFirst({
    where: and(
      eq(tables.deploymentHistory.appId, app.id),
      eq(tables.deploymentHistory.deploymentHash, deploymentHash),
    ),
  });

  if (existingVersion) {
    throw new Error(
      `This configuration is already deployed as version ${existingVersion.version}`,
    );
  }

  // Get next version number
  const latestVersion = await db.query.deploymentHistory.findFirst({
    where: eq(tables.deploymentHistory.appId, app.id),
    orderBy: desc(tables.deploymentHistory.version),
  });

  const version = (latestVersion?.version || 0) + 1;

  // Generate Dockerfile
  const dockerfile = generateDockerfile(configSnapshot);

  // Create deployment history record
  const deploymentHistoryRecords = await db
    .insert(tables.deploymentHistory)
    .values({
      appId: app.id,
      version,
      configSnapshot,
      deploymentHash,
      dockerfile,
      status: "PENDING",
    })
    .returning();

  const deploymentHistory = deploymentHistoryRecords[0];
  if (!deploymentHistory) {
    throw new Error("Failed to create deployment history");
  }

  return { deploymentHistory, configSnapshot };
}

/**
 * Reconstruct deployment config with decrypted secrets
 */
export async function reconstructDeploymentWithSecrets(
  configSnapshot: DeploymentConfigSnapshot,
): Promise<DeploymentConfigSnapshot> {
  if (!configSnapshot.secrets || configSnapshot.secrets.length === 0) {
    return configSnapshot;
  }

  const secretValues: Record<string, string> = {};

  for (const secretRef of configSnapshot.secrets) {
    // Get specific version of secret
    const secretVersion = await db.query.secretVersions.findFirst({
      where: (secretVersions, { and, eq }) =>
        and(
          eq(secretVersions.secretId, secretRef.secretId),
          eq(secretVersions.version, secretRef.version),
        ),
    });

    if (secretVersion) {
      secretValues[secretRef.key] = decryptSecret(secretVersion.value);
    } else {
      // Fallback to current secret if version not found
      const currentSecret = await db.query.secrets.findFirst({
        where: eq(tables.secrets.id, secretRef.secretId),
      });

      if (currentSecret) {
        secretValues[secretRef.key] = decryptSecret(currentSecret.value);
      }
    }
  }

  return {
    ...configSnapshot,
    environment: {
      ...configSnapshot.environment,
      ...secretValues,
    },
  };
}

/**
 * Mark deployment as active and update app status
 */
export async function markDeploymentActive(
  appId: string,
  deploymentHistoryId: string,
  dockerImage?: string,
): Promise<void> {
  // Mark old active deployment as rolled back
  const app = await db.query.apps.findFirst({
    where: eq(tables.apps.id, appId),
  });

  if (app?.activeDeploymentHistoryId) {
    await db
      .update(tables.deploymentHistory)
      .set({ status: "ROLLED_BACK" })
      .where(eq(tables.deploymentHistory.id, app.activeDeploymentHistoryId));
  }

  // Update deployment history
  await db
    .update(tables.deploymentHistory)
    .set({
      status: "ACTIVE",
      deployedAt: new Date(),
      dockerImage,
    })
    .where(eq(tables.deploymentHistory.id, deploymentHistoryId));

  // Update app
  await db
    .update(tables.apps)
    .set({
      activeDeploymentHistoryId: deploymentHistoryId,
      status: "running",
      lastDeployedAt: new Date().toISOString(),
    })
    .where(eq(tables.apps.id, appId));
}

/**
 * Mark deployment as failed
 */
export async function markDeploymentFailed(
  deploymentHistoryId: string,
  error: string,
): Promise<void> {
  await db
    .update(tables.deploymentHistory)
    .set({
      status: "FAILED",
      metadata: { error },
    })
    .where(eq(tables.deploymentHistory.id, deploymentHistoryId));
}
