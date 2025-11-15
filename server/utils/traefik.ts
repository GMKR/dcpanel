import type { InferSelectModel } from "drizzle-orm";

interface TraefikLabels {
  [key: string]: string;
}

export type ServiceRoute = InferSelectModel<typeof tables.serviceRoutes>;

/**
 * Generate Traefik labels for a service based on its routes
 */
export function generateTraefikLabels(
  service: {
    id: string;
    name: string;
  },
  routes: ServiceRoute[]
): TraefikLabels {
  if (routes.length === 0) {
    return {
      'traefik.enable': 'false',
    };
  }

  const labels: TraefikLabels = {
    'traefik.enable': 'true',
  };

  routes.forEach((route) => {
    const routerName = `${service.name}-${route.id}`;

    // Build route rule
    let rule = '';
    if (route.type === 'domain' && route.domain) {
      rule = `Host(\`${route.domain}\`)`;
    } else if (route.type === 'path' && route.path) {
      if (route.domain) {
        rule = `Host(\`${route.domain}\`) && PathPrefix(\`${route.path}\`)`;
      } else {
        rule = `PathPrefix(\`${route.path}\`)`;
      }
    }

    if (!rule) {
      return; // Skip invalid routes
    }

    // Router configuration
    labels[`traefik.http.routers.${routerName}.rule`] = rule;

    if (route.priority) {
      labels[`traefik.http.routers.${routerName}.priority`] = route.priority.toString();
    }

    // Entry points and TLS
    if (route.tlsEnabled) {
      labels[`traefik.http.routers.${routerName}.entrypoints`] = 'websecure';
      labels[`traefik.http.routers.${routerName}.tls`] = 'true';
      labels[`traefik.http.routers.${routerName}.tls.certresolver`] = 'letsencrypt';
    } else {
      labels[`traefik.http.routers.${routerName}.entrypoints`] = 'web';
    }

    // Strip prefix middleware
    if (route.stripPrefix && route.path) {
      const stripMiddleware = `${routerName}-strip`;
      labels[`traefik.http.middlewares.${stripMiddleware}.stripprefix.prefixes`] = route.path;
      labels[`traefik.http.routers.${routerName}.middlewares`] = stripMiddleware;
    }

    // Service configuration (port mapping)
    labels[`traefik.http.services.${routerName}.loadbalancer.server.port`] = route.targetPort.toString();
  });

  return labels;
}

/**
 * Ensure traefik-network is included in the list of networks
 */
export function ensureTraefikNetwork(networks: string[]): string[] {
  const traefikNetwork = 'traefik-network';
  return networks.includes(traefikNetwork)
    ? networks
    : [...networks, traefikNetwork];
}
