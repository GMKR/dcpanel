import { desc, eq } from "drizzle-orm";
import type { DeploymentConfigSnapshot } from "../../../../../shared/types/shared.zod";

export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);
  const { targetVersionId } = await readValidatedBody(event, DeploymentRollbackBodySchema.parseAsync);

  // Verify app exists
  const app = await db.query.apps.findFirst({
    where: eq(tables.apps.id, appId),
  });

  if (!app) {
    throw createError({ statusCode: 404, statusMessage: "App not found" });
  }

  // Get target deployment version
  const targetVersion = await db.query.deploymentHistory.findFirst({
    where: eq(tables.deploymentHistory.id, targetVersionId),
  });

  if (!targetVersion || targetVersion.appId !== appId) {
    throw createError({ statusCode: 404, statusMessage: "Target deployment not found" });
  }

  if (targetVersion.status !== "ACTIVE" && targetVersion.status !== "ROLLED_BACK") {
    throw createError({
      statusCode: 400,
      statusMessage: "Can only rollback to previously active deployments",
    });
  }

  // Get latest version number
  const latestVersion = await db.query.deploymentHistory.findFirst({
    where: eq(tables.deploymentHistory.appId, appId),
    orderBy: desc(tables.deploymentHistory.version),
  });

  const newVersion = (latestVersion?.version || 0) + 1;

  // Create new deployment history entry from target snapshot
  const newDeployments = await db
    .insert(tables.deploymentHistory)
    .values({
      appId,
      version: newVersion,
      configSnapshot: targetVersion.configSnapshot,
      deploymentHash: targetVersion.deploymentHash,
      dockerfile: targetVersion.dockerfile,
      dockerImage: targetVersion.dockerImage,
      status: "DEPLOYING",
      rollbackFromId: targetVersionId,
      deployedAt: new Date(),
      metadata: {
        rollbackReason: "Manual rollback",
        rollbackFromVersion: targetVersion.version,
      },
    })
    .returning();

  const newDeployment = newDeployments[0];
  if (!newDeployment) {
    throw createError({ statusCode: 500, statusMessage: "Failed to create rollback deployment" });
  }

  // Reconstruct full config with secrets for deployment
  // Note: The fullConfig would be used for actual deployment to container runtime
  await reconstructDeploymentWithSecrets(
    targetVersion.configSnapshot,
  );

  // Mark old active deployment as rolled back
  if (app.activeDeploymentHistoryId) {
    await db
      .update(tables.deploymentHistory)
      .set({ status: "ROLLED_BACK" })
      .where(eq(tables.deploymentHistory.id, app.activeDeploymentHistoryId));
  }

  // Update app's active deployment
  await db
    .update(tables.apps)
    .set({
      activeDeploymentHistoryId: newDeployment.id,
      status: "deploying",
    })
    .where(eq(tables.apps.id, appId));

  // TODO: Implement actual deployment logic here
  // This would involve:
  // 1. Building/pulling the Docker image
  // 2. Starting the container with the config
  // 3. Updating Traefik routes
  // 4. Running health checks

  // For now, mark as active
  await db
    .update(tables.deploymentHistory)
    .set({ status: "ACTIVE" })
    .where(eq(tables.deploymentHistory.id, newDeployment.id));

  await db
    .update(tables.apps)
    .set({ status: "running" })
    .where(eq(tables.apps.id, appId));

  return newDeployment;
});

/**
 * Reconstructs deployment config with decrypted secrets
 */
async function reconstructDeploymentWithSecrets(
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
