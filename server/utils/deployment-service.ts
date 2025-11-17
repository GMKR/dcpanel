import { eq } from "drizzle-orm";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { execa, type ExecaError } from "execa";

// Base directory for all app deployments (should be mounted in Docker)
const APPS_BASE_DIR = useRuntimeConfig().apps.dir;

/**
 * Get the deployment directory for an app
 */
function getAppDir(appId: string): string {
  return join(APPS_BASE_DIR, appId);
}

/**
 * Get the docker-compose file path for an app
 */
function getComposeFilePath(appId: string): string {
  return join(getAppDir(appId), "docker-compose.yml");
}

/**
 * Fetch app with all its services and relations
 */
async function fetchAppWithServices(appId: string): Promise<AppWithServices> {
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
    },
  });

  if (!app) {
    throw new Error(`App with ID ${appId} not found`);
  }

  return app as AppWithServices;
}

/**
 * Update app status in database
 */
async function updateAppStatus(
  appId: string,
  status: "idle" | "deploying" | "running" | "stopping" | "stopped" | "failed",
  error?: string,
) {
  await db
    .update(tables.apps)
    .set({
      status,
      lastError: error || null,
    })
    .where(eq(tables.apps.id, appId));
}

/**
 * Deploy an application (ATOMIC operation with deployment history)
 */
export async function deployApp(appId: string): Promise<{ success: true; message: string }> {
  const appDir = getAppDir(appId);
  const composePath = getComposeFilePath(appId);
  let deploymentHistoryId: string | undefined;

  try {
    // 1. Update status to deploying
    await updateAppStatus(appId, "deploying");

    // 2. Fetch app configuration from DB (source of truth)
    const app = await fetchAppWithServices(appId);

    // 3. Validate app configuration
    const validation = validateAppForDeployment(app);
    if (!validation.valid) {
      const errorMessages = validation.errors.map(e => `${e.field}: ${e.message}`).join(", ");
      throw new Error(`Validation failed: ${errorMessages}`);
    }

    // 4. Check for circular dependencies
    const circularCheck = checkCircularDependencies(app);
    if (!circularCheck.valid) {
      const errorMessages = circularCheck.errors.map(e => e.message).join(", ");
      throw new Error(`Circular dependency detected: ${errorMessages}`);
    }

    // 5. Create deployment version with config snapshot
    const { deploymentHistory } = await createDeploymentVersion(app);
    deploymentHistoryId = deploymentHistory.id;

    // 6. Update deployment status to building
    await db
      .update(tables.deploymentHistory)
      .set({ status: "BUILDING" })
      .where(eq(tables.deploymentHistory.id, deploymentHistoryId));

    // 7. Generate docker-compose content
    const composeContent = generateDockerCompose(app);

    // 8. Create app directory if it doesn't exist
    await mkdir(appDir, { recursive: true });

    // 9. Write docker-compose.yml
    await writeFile(composePath, composeContent, "utf-8");

    // 10. Validate docker-compose file
    try {
      await execa("docker", ["compose", "-f", composePath, "config", "--quiet"], {
        cwd: appDir,
      });
    } catch (error) {
      const errorMessage = (error as ExecaError).stderr || (error as Error).message || "Unknown validation error";
      throw new Error(`Invalid compose file: ${errorMessage}`);
    }

    // 11. Update deployment status to deploying
    await db
      .update(tables.deploymentHistory)
      .set({ status: "DEPLOYING" })
      .where(eq(tables.deploymentHistory.id, deploymentHistoryId));

    // 12. Pull images (respects pull_policy from docker-compose.yml)
    try {
      const { stdout: pullStdout } = await execa("docker", ["compose", "-f", composePath, "pull"], {
        cwd: appDir,
        timeout: 600000, // 10 min timeout for large images
      });
      console.log("Docker compose pull output:", pullStdout);
    } catch (pullError) {
      const errorMessage = (pullError as ExecaError).stderr || (pullError as Error).message;
      console.warn("Image pull warning (may be expected if using local images or pull policy 'never'):", errorMessage);
    }

    // 13. Run docker compose up -d (will use pulled images)
    const { stdout, stderr } = await execa("docker", ["compose", "-f", composePath, "up", "-d"], {
      cwd: appDir,
      timeout: 300000, // 5 min timeout
      all: true,
    });

    console.log("Docker compose output:", stdout);
    if (stderr) console.error("Docker compose stderr:", stderr);

    // 14. Mark deployment as active
    await markDeploymentActive(appId, deploymentHistoryId);

    return {
      success: true,
      message: `App ${app.name} deployed successfully (version ${deploymentHistory.version})`,
    };
  } catch (error) {
    // Atomic cleanup: if deployment fails, clean up and mark as failed
    const errorMessage = (error as ExecaError).stderr
      ? `${(error as ExecaError).stderr} (exit code: ${(error as ExecaError).exitCode})`
      : (error as Error).message || "Unknown error";

    try {
      // Try to clean up the directory
      await rm(appDir, { recursive: true, force: true });
    } catch (cleanupError) {
      console.error("Cleanup failed:", cleanupError);
    }

    // Update deployment history as failed
    if (deploymentHistoryId) {
      await markDeploymentFailed(deploymentHistoryId, errorMessage);
    }

    // Update DB status to failed
    await updateAppStatus(appId, "failed", errorMessage);

    throw new Error(`Deployment failed: ${errorMessage}`);
  }
}

/**
 * Stop an application
 */
export async function stopApp(appId: string): Promise<{ success: true; message: string }> {
  const appDir = getAppDir(appId);
  const composePath = getComposeFilePath(appId);

  try {
    // 1. Update status to stopping
    await updateAppStatus(appId, "stopping");

    // 2. Run docker compose down
    const { stdout, stderr } = await execa("docker", ["compose", "-f", composePath, "down"], {
      cwd: appDir,
      timeout: 120000, // 2 min timeout
    });

    console.log("Docker compose down output:", stdout);
    if (stderr) console.error("Docker compose down stderr:", stderr);

    // 3. Remove directory
    await rm(appDir, { recursive: true, force: true });

    // 4. Update status to stopped
    await updateAppStatus(appId, "stopped");

    return {
      success: true,
      message: "App stopped successfully",
    };
  } catch (error) {
    const execaErr = error as ExecaError;
    const errorMessage = execaErr.stderr?.toString() || execaErr.message || "Unknown error";
    await updateAppStatus(appId, "failed", errorMessage);
    throw new Error(`Stop failed: ${errorMessage}`);
  }
}

/**
 * Restart an application (redeploy)
 */
export async function restartApp(appId: string): Promise<{ success: true; message: string }> {
  try {
    // Stop first (if running)
    const app = await db.query.apps.findFirst({
      where: eq(tables.apps.id, appId),
    });

    if (app?.status === "running") {
      await stopApp(appId);
    }

    // Then deploy
    return await deployApp(appId);
  } catch (error) {
    const errorMessage = (error as ExecaError).stderr || (error as Error).message || "Unknown error";
    throw new Error(`Restart failed: ${errorMessage}`);
  }
}

/**
 * Get app logs (non-streaming)
 */
export async function getAppLogs(
  appId: string,
  options?: { tail?: number }
): Promise<string> {
  const composePath = getComposeFilePath(appId);
  const appDir = getAppDir(appId);

  try {
    const args = ["compose", "-f", composePath, "logs"];

    if (options?.tail) {
      args.push(`--tail=${options.tail}`);
    }

    const { stdout } = await execa("docker", args, {
      cwd: appDir,
      timeout: 30000, // 30 sec timeout
    });

    return stdout;
  } catch (error) {
    const errorMessage = (error as ExecaError).stderr || (error as Error).message || "Unknown error";
    throw new Error(`Failed to get logs: ${errorMessage}`);
  }
}

/**
 * Stream app logs in real-time
 */
export async function streamAppLogs(
  appId: string,
  onData: (data: string) => void,
  options?: { tail?: number }
): Promise<() => void> {
  const composePath = getComposeFilePath(appId);
  const appDir = getAppDir(appId);

  const args = ["compose", "-f", composePath, "logs", "-f"];

  if (options?.tail) {
    args.push(`--tail=${options.tail}`);
  }

  const subprocess = execa("docker", args, {
    cwd: appDir,
    buffer: false, // Don't buffer output for streaming
  });

  // Handle stdout data
  subprocess.stdout?.on("data", (chunk: Buffer) => {
    onData(chunk.toString());
  });

  // Handle stderr data
  subprocess.stderr?.on("data", (chunk: Buffer) => {
    onData(chunk.toString());
  });

  // Handle errors
  subprocess.catch((error: ExecaError) => {
    if (error.isTerminated) {
      // Process was intentionally killed, not an error
      return;
    }
    onData(`\nError streaming logs: ${error.message}\n`);
  });

  // Return cleanup function
  return () => {
    subprocess.kill("SIGTERM");
  };
}

/**
 * Orphan container information
 */
export interface OrphanContainer {
  containerId: string;
  containerName: string;
  image: string;
  status: string;
  appId: string;
  serviceName: string;
}

/**
 * Detect orphaned containers (containers that exist in Docker but not in the database)
 */
export async function detectOrphanContainers(): Promise<OrphanContainer[]> {
  try {
    // Get all running containers with dc-panel prefix using JSON format
    const { stdout } = await execa("docker", [
      "ps", "-a",
      "--filter", "name=dc-panel_",
      "--format", "{{json .}}",
    ]);

    if (!stdout.trim()) {
      return [];
    }

    const runningContainers = stdout
      .trim()
      .split("\n")
      .map(line => {
        try {
          const container = JSON.parse(line);
          // Parse container name: dc-panel_${app.id}_${service.name}
          const match = container.Names.match(/^dc-panel_([^_]+)_(.+)$/);
          if (!match) return null;

          return {
            containerId: container.ID,
            containerName: container.Names,
            image: container.Image,
            status: container.Status,
            appId: match[1],
            serviceName: match[2],
          };
        } catch {
          // Skip malformed JSON lines
          return null;
        }
      })
      .filter((c): c is OrphanContainer => c !== null);

    // Get all apps and their services from database
    const apps = await db.query.apps.findMany({
      with: {
        services: true,
      },
    });

    // Create a map of app+service combinations that should exist
    const validContainers = new Set<string>();
    apps.forEach(app => {
      app.services.forEach(service => {
        validContainers.add(`${app.id}_${service.name}`);
      });
    });

    // Filter out containers that don't exist in the database
    const orphans = runningContainers.filter(container => {
      const key = `${container.appId}_${container.serviceName}`;
      return !validContainers.has(key);
    });

    return orphans;
  } catch (error) {
    const errorMessage = (error as ExecaError).stderr || (error as Error).message || "Unknown error";
    throw new Error(`Failed to detect orphan containers: ${errorMessage}`);
  }
}

/**
 * Remove orphaned containers
 */
export async function removeOrphanContainers(
  containerIds: string[]
): Promise<{ success: true; removed: string[] }> {
  if (containerIds.length === 0) {
    return { success: true, removed: [] };
  }

  try {
    // Stop and remove containers
    await execa("docker", ["stop", ...containerIds], {
      timeout: 60000, // 1 min timeout for stopping
    });
    await execa("docker", ["rm", ...containerIds], {
      timeout: 30000, // 30 sec timeout for removal
    });

    return {
      success: true,
      removed: containerIds,
    };
  } catch (error) {
    const errorMessage = (error as ExecaError).stderr || (error as Error).message || "Unknown error";
    throw new Error(`Failed to remove orphan containers: ${errorMessage}`);
  }
}
