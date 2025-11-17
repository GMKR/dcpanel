
/**
 * Generates a Dockerfile from a deployment config snapshot
 * @param configSnapshot - The deployment configuration
 * @returns Dockerfile content as string
 */
export function generateDockerfile(
  configSnapshot: DeploymentConfigSnapshot,
): string {
  const lines: string[] = [];

  // Base image
  lines.push(`FROM ${configSnapshot.app.image}`);
  lines.push("");

  // Working directory
  if (configSnapshot.app.workingDir) {
    lines.push(`WORKDIR ${configSnapshot.app.workingDir}`);
    lines.push("");
  }

  // Environment variables (non-secret only)
  if (configSnapshot.environment && Object.keys(configSnapshot.environment).length > 0) {
    lines.push("# Environment variables");
    for (const [key, value] of Object.entries(configSnapshot.environment)) {
      lines.push(`ENV ${key}="${value}"`);
    }
    lines.push("");
  }

  // Expose ports
  if (configSnapshot.ports && configSnapshot.ports.length > 0) {
    lines.push("# Exposed ports");
    for (const port of configSnapshot.ports) {
      lines.push(`EXPOSE ${port.containerPort}/${port.protocol}`);
    }
    lines.push("");
  }

  // Health check
  if (configSnapshot.healthCheck) {
    const interval = configSnapshot.healthCheck.interval;
    const timeout = configSnapshot.healthCheck.timeout;
    const retries = configSnapshot.healthCheck.retries;
    const test = configSnapshot.healthCheck.text;

    lines.push("# Health check");
    lines.push(
      `HEALTHCHECK --interval=${interval}s --timeout=${timeout}s --retries=${retries} \\`,
    );
    lines.push(`  CMD ${test}`);
    lines.push("");
  }

  // Command
  if (configSnapshot.app.command) {
    lines.push(`CMD ${configSnapshot.app.command}`);
  }

  return lines.join("\n").trim();
}
