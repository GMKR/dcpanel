import { createHash } from "node:crypto";
import stringify from "safe-stable-stringify";
import { eq } from "drizzle-orm";
import type { AppWithServices } from "./docker-compose-generator";

/**
 * Generate a stable, deterministic hash from app configuration
 * This hash represents the deployment state of the app
 */
export function generateDeploymentHash(app: AppWithServices): string {
  // Extract only deployment-relevant configuration
  // Sort arrays by stable keys to ensure deterministic order
  const config = {
    appId: app.id,
    appName: app.name,
    services: app.services
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(service => ({
        name: service.name,
        image: service.image,
        command: service.command || null,
        pullPolicy: service.pullPolicy,
        restartPolicy: service.restartPolicy,

        ports: service.ports
          .sort((a, b) => a.containerPort - b.containerPort)
          .map(p => ({
            hostPort: p.hostPort,
            containerPort: p.containerPort,
            protocol: p.protocol,
          })),

        envVars: service.envVars
          .sort((a, b) => a.key.localeCompare(b.key))
          .map(e => ({
            key: e.key,
            value: e.value,
          })),

        volumes: service.volumes
          .sort((a, b) => a.target.localeCompare(b.target))
          .map(v => ({
            name: v.name,
            type: v.type,
            source: v.source,
            target: v.target,
            readOnly: v.readOnly,
          })),

        networks: service.networks
          .sort((a, b) => a.networkName.localeCompare(b.networkName))
          .map(n => ({
            networkName: n.networkName,
          })),

        routes: service.routes
          .sort((a, b) => (a.priority || 0) - (b.priority || 0))
          .map(r => ({
            type: r.type,
            domain: r.domain,
            path: r.path,
            targetPort: r.targetPort,
            priority: r.priority,
            tlsEnabled: r.tlsEnabled,
            stripPrefix: r.stripPrefix,
          })),

        dependencies: service.dependencies
          .sort((a, b) => a.dependencyServiceId.localeCompare(b.dependencyServiceId))
          .map(d => ({
            dependencyServiceId: d.dependencyServiceId,
            condition: d.condition,
          })),

        limits: service.limits ? {
          memory: service.limits.memory,
          cpu: service.limits.cpu,
        } : null,

        healthCheck: service.healthCheck ? {
          text: service.healthCheck.text,
          interval: service.healthCheck.interval,
          timeout: service.healthCheck.timeout,
          retries: service.healthCheck.retries,
        } : null,
      })),
  };

  // Use safe-stable-stringify for deterministic JSON
  const stableJson = stringify(config);

  // Generate SHA-256 hash
  return createHash("sha256").update(stableJson, "utf-8").digest("hex");
}

/**
 * Check if app has undeployed changes
 */
export async function checkForUndeployedChanges(appId: string): Promise<{
  hasChanges: boolean;
  currentHash: string;
  deployedHash: string | null;
}> {
  const app = await db.query.apps.findFirst({
    where: eq(tables.apps.id, appId),
    with: {
      services: {
        with: {
          ports: true,
          volumes: true,
          envVars: true,
          networks: true,
          dependencies: true,
          routes: true,
        },
      },
      activeDeployment: true,
    },
  });

  if (!app) {
    throw new Error(`App ${appId} not found`);
  }

  const currentHash = generateDeploymentHash(app as AppWithServices);
  const deployedHash = app.activeDeployment?.deploymentHash || null;

  return {
    hasChanges: currentHash !== deployedHash,
    currentHash,
    deployedHash,
  };
}
