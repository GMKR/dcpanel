import type { InferSelectModel } from "drizzle-orm";
import yaml from "js-yaml";

type App = InferSelectModel<typeof tables.apps>;
type Service = InferSelectModel<typeof tables.services>;
type ServicePort = InferSelectModel<typeof tables.servicePorts>;
type ServiceVolume = InferSelectModel<typeof tables.serviceVolumes>;
type ServiceEnvVar = InferSelectModel<typeof tables.serviceEnvVars>;
type ServiceNetwork = InferSelectModel<typeof tables.serviceNetworks>;
type ServiceDependency = InferSelectModel<typeof tables.serviceDependencies>;
type ServiceRoute = InferSelectModel<typeof tables.serviceRoutes>;

export interface ServiceWithRelations extends Service {
  ports: ServicePort[];
  volumes: ServiceVolume[];
  envVars: ServiceEnvVar[];
  networks: ServiceNetwork[];
  dependencies: ServiceDependency[];
  routes: ServiceRoute[];
}

export interface AppWithServices extends App {
  services: ServiceWithRelations[];
}

interface ComposeService {
  image: string;
  pull_policy?: string;
  restart: string;
  container_name: string;
  command?: string;
  ports?: string[];
  environment?: Record<string, string>;
  volumes?: string[];
  networks?: Record<string, unknown>;
  labels?: Record<string, string>;
  deploy?: {
    resources: {
      limits: {
        memory?: string;
        cpus?: string;
      };
    };
  };
  healthcheck?: {
    test: string[];
    interval: string;
    timeout: string;
    retries: number;
  };
  depends_on?: Record<string, { condition: string }>;
}

interface ComposeConfig {
  name: string;
  services: Record<string, ComposeService>;
  networks?: Record<string, { driver?: string; external?: boolean }>;
  volumes?: Record<string, Record<string, never>>;
}

/**
 * Generates a docker-compose.yml content from app configuration
 */
export function generateDockerCompose(app: AppWithServices): string {
  const compose: ComposeConfig = {
    name: app.id, // Docker Compose project name for resource isolation
    services: {},
  };

  const networks = new Set<string>();
  const volumes = new Set<string>();

  // Build service ID to name mapping for dependencies
  const serviceIdToName = new Map<string, string>();
  app.services.forEach(service => {
    serviceIdToName.set(service.id, service.name);
  });

  // Generate each service
  for (const service of app.services) {
    if (!service.image) {
      throw new Error(`Service ${service.name} is missing an image`);
    }

    const serviceConfig: ComposeService = {
      image: service.image,
      pull_policy: service.pullPolicy,
      restart: service.restartPolicy,
      container_name: `dc-panel_${app.id}_${service.name}`,
    };

    // Command
    if (service.command) {
      serviceConfig.command = service.command;
    }

    // Ports
    if (service.ports.length > 0) {
      serviceConfig.ports = service.ports.map(p =>
        `${p.hostPort}:${p.containerPort}/${p.protocol}`
      );
    }

    // Environment variables
    if (service.envVars.length > 0) {
      serviceConfig.environment = service.envVars.reduce((acc, env) => {
        acc[env.key] = env.value;
        return acc;
      }, {} as Record<string, string>);
    }

    // Volumes
    if (service.volumes.length > 0) {
      serviceConfig.volumes = service.volumes.map(v => {
        if (v.type === 'volume') {
          volumes.add(v.name);
          return v.readOnly
            ? `${v.name}:${v.target}:ro`
            : `${v.name}:${v.target}`;
        } else if (v.type === 'bind') {
          const source = v.source || v.name;
          return v.readOnly
            ? `${source}:${v.target}:ro`
            : `${source}:${v.target}`;
        }
        return `${v.name}:${v.target}`;
      });
    }

    // Networks - always include traefik-network if routes exist
    const serviceNetworks = service.networks.map(n => n.networkName);
    if (service.routes && service.routes.length > 0) {
      if (!serviceNetworks.includes('traefik-network')) {
        serviceNetworks.push('traefik-network');
      }
    }

    if (serviceNetworks.length > 0) {
      serviceConfig.networks = serviceNetworks.reduce((acc, net) => {
        networks.add(net);
        acc[net] = {};
        return acc;
      }, {} as Record<string, unknown>);
    }

    // Traefik labels
    if (service.routes && service.routes.length > 0) {
      const traefikLabels = generateTraefikLabels(
        { id: service.id, name: service.name },
        service.routes
      );
      serviceConfig.labels = traefikLabels;
    }

    // Resource limits
    if (service.limits) {
      serviceConfig.deploy = {
        resources: {
          limits: {},
        },
      };
      if (service.limits.memory) {
        serviceConfig.deploy.resources.limits.memory = `${service.limits.memory}M`;
      }
      if (service.limits.cpu) {
        serviceConfig.deploy.resources.limits.cpus = `${service.limits.cpu / 100}`;
      }
    }

    // Health check
    if (service.healthCheck) {
      serviceConfig.healthcheck = {
        test: service.healthCheck.text.split(' '),
        interval: `${service.healthCheck.interval}s`,
        timeout: `${service.healthCheck.timeout}s`,
        retries: service.healthCheck.retries,
      };
    }

    // Dependencies
    if (service.dependencies.length > 0) {
      serviceConfig.depends_on = service.dependencies.reduce((acc, dep) => {
        const depServiceName = serviceIdToName.get(dep.dependencyServiceId);
        if (depServiceName) {
          acc[depServiceName] = {
            condition: dep.condition || 'service_started',
          };
        }
        return acc;
      }, {} as Record<string, { condition: string }>);
    }

    compose.services[service.name] = serviceConfig;
  }

  // Add networks if any
  if (networks.size > 0) {
    compose.networks = {};
    networks.forEach(network => {
      // traefik-network is external (created by main docker-compose.yml)
      if (network === 'traefik-network') {
        compose.networks![network] = {
          external: true,
        };
      } else {
        compose.networks![network] = {
          driver: 'bridge',
        };
      }
    });
  }

  // Add volumes if any
  if (volumes.size > 0) {
    compose.volumes = {};
    volumes.forEach(volume => {
      compose.volumes![volume] = {};
    });
  }

  const header = `# Generated by DC Panel for app: ${app.name}\n` +
                 `# App ID: ${app.id}\n` +
                 `# Generated at: ${new Date().toISOString()}\n\n`;

  return header + yaml.dump(compose, {
    indent: 2,
    lineWidth: -1,
    noRefs: true,
    quotingType: '"',
  });
}
