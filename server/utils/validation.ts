

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

/**
 * Validates an app configuration before deployment
 */
export function validateAppForDeployment(app: AppWithServices): ValidationResult {
  const errors: ValidationError[] = [];

  // 1. Check if app has services
  if (!app.services || app.services.length === 0) {
    errors.push({
      field: "services",
      message: "App must have at least one service",
    });
    return { valid: false, errors };
  }

  // 2. Validate each service
  app.services.forEach((service, index) => {
    const servicePrefix = `services[${index}]`;

    // Check if service has an image
    if (!service.image) {
      errors.push({
        field: `${servicePrefix}.image`,
        message: `Service '${service.name}' is missing an image`,
      });
    }

    // Check if service name is valid (docker compose naming)
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(service.name)) {
      errors.push({
        field: `${servicePrefix}.name`,
        message: `Service name '${service.name}' is invalid. Must start with alphanumeric and contain only alphanumeric, underscore, or hyphen`,
      });
    }

    // Check for port conflicts within the same app
    const usedHostPorts = new Set<string>();
    service.ports.forEach((port, portIndex) => {
      const portKey = `${port.hostPort}/${port.protocol}`;
      if (usedHostPorts.has(portKey)) {
        errors.push({
          field: `${servicePrefix}.ports[${portIndex}]`,
          message: `Port ${port.hostPort}/${port.protocol} is used multiple times`,
        });
      }
      usedHostPorts.add(portKey);

      // Validate port ranges
      if (port.containerPort && (port.containerPort < 1 || port.containerPort > 65535)) {
        errors.push({
          field: `${servicePrefix}.ports[${portIndex}].containerPort`,
          message: `Container port must be between 1 and 65535`,
        });
      }
      if (port.hostPort && (port.hostPort < 1 || port.hostPort > 65535)) {
        errors.push({
          field: `${servicePrefix}.ports[${portIndex}].hostPort`,
          message: `Host port must be between 1 and 65535`,
        });
      }
    });

    // Validate volume targets
    service.volumes.forEach((volume, volumeIndex) => {
      if (!volume.target) {
        errors.push({
          field: `${servicePrefix}.volumes[${volumeIndex}].target`,
          message: `Volume target path is required`,
        });
      }

      // For bind mounts, source is required
      if (volume.type === 'bind' && !volume.source) {
        errors.push({
          field: `${servicePrefix}.volumes[${volumeIndex}].source`,
          message: `Bind mount requires a source path`,
        });
      }
    });

    // Validate environment variables
    const usedEnvKeys = new Set<string>();
    service.envVars.forEach((env, envIndex) => {
      if (usedEnvKeys.has(env.key)) {
        errors.push({
          field: `${servicePrefix}.envVars[${envIndex}].key`,
          message: `Environment variable '${env.key}' is defined multiple times`,
        });
      }
      usedEnvKeys.add(env.key);

      // Check for empty keys
      if (!env.key || env.key.trim() === "") {
        errors.push({
          field: `${servicePrefix}.envVars[${envIndex}].key`,
          message: `Environment variable key cannot be empty`,
        });
      }
    });

    // Validate dependencies don't create cycles
    service.dependencies.forEach((dep, depIndex) => {
      if (dep.dependencyServiceId === service.id) {
        errors.push({
          field: `${servicePrefix}.dependencies[${depIndex}]`,
          message: `Service cannot depend on itself`,
        });
      }
    });
  });

  // 3. Check for service name uniqueness
  const serviceNames = new Set<string>();
  app.services.forEach((service, index) => {
    if (serviceNames.has(service.name)) {
      errors.push({
        field: `services[${index}].name`,
        message: `Service name '${service.name}' is duplicated`,
      });
    }
    serviceNames.add(service.name);
  });

  // 4. Validate dependency references exist
  const serviceIds = new Set(app.services.map(s => s.id));
  app.services.forEach((service, index) => {
    service.dependencies.forEach((dep, depIndex) => {
      if (!serviceIds.has(dep.dependencyServiceId)) {
        errors.push({
          field: `services[${index}].dependencies[${depIndex}]`,
          message: `Dependency references non-existent service`,
        });
      }
    });
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Check for circular dependencies in services
 */
export function checkCircularDependencies(app: AppWithServices): ValidationResult {
  const errors: ValidationError[] = [];
  const serviceGraph = new Map<string, string[]>();

  // Build dependency graph
  app.services.forEach(service => {
    const deps = service.dependencies.map(d => d.dependencyServiceId);
    serviceGraph.set(service.id, deps);
  });

  // DFS to detect cycles
  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  function hasCycle(serviceId: string, path: string[] = []): boolean {
    visited.add(serviceId);
    recursionStack.add(serviceId);

    const dependencies = serviceGraph.get(serviceId) || [];
    for (const depId of dependencies) {
      if (!visited.has(depId)) {
        if (hasCycle(depId, [...path, serviceId])) {
          return true;
        }
      } else if (recursionStack.has(depId)) {
        // Found a cycle
        const service = app.services.find(s => s.id === serviceId);
        errors.push({
          field: `services`,
          message: `Circular dependency detected: ${service?.name} -> ... -> ${service?.name}`,
        });
        return true;
      }
    }

    recursionStack.delete(serviceId);
    return false;
  }

  for (const service of app.services) {
    if (!visited.has(service.id)) {
      hasCycle(service.id);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
