
import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { serviceId } = await getValidatedRouterParams(event, ServiceParamsSchema.parseAsync);
  const payload = await readValidatedBody(event, ServiceUpdateBodySchema.parseAsync);

  const { ports, volumes, envVars, networks, dependencies, ...serviceData } = payload;

  try {
    const updatedService = await db.transaction(async (tx) => {
      // Update the core service properties if they exist in the payload
      if (Object.keys(serviceData).length > 0) {
        await tx.update(tables.services).set({
          name: serviceData.name,
          image: serviceData.image,
          registryId: serviceData.registryId,
          pullPolicy: serviceData.pullPolicy,
          command: serviceData.command || undefined,
          restartPolicy: serviceData.restartPolicy || 'on-failure',
          limits: serviceData.limits,
          healthCheck: serviceData.healthCheck,
        }).where(eq(tables.services.id, serviceId));
      }

      // For related items, we'll clear existing ones and insert the new ones.
      // This is simpler than trying to diff the changes.

      if (ports) {
        await tx.delete(tables.servicePorts).where(eq(tables.servicePorts.serviceId, serviceId));
        if (ports.length > 0) {
          await tx.insert(tables.servicePorts).values(ports.map((p) => ({ ...p, serviceId })));
        }
      }

      if (volumes) {
        await tx.delete(tables.serviceVolumes).where(eq(tables.serviceVolumes.serviceId, serviceId));
        if (volumes.length > 0) {
          await tx.insert(tables.serviceVolumes).values(volumes.map((v) => ({ ...v, serviceId })));
        }
      }

      if (envVars) {
        await tx.delete(tables.serviceEnvVars).where(eq(tables.serviceEnvVars.serviceId, serviceId));
        if (envVars.length > 0) {
          await tx.insert(tables.serviceEnvVars).values(envVars.map((e) => ({ ...e, serviceId })));
        }
      }

      if (networks) {
        await tx.delete(tables.serviceNetworks).where(eq(tables.serviceNetworks.serviceId, serviceId));
        if (networks.length > 0) {
          await tx.insert(tables.serviceNetworks).values(networks.map((n) => ({ ...n, serviceId })));
        }
      }

      if (dependencies) {
        await tx.delete(tables.serviceDependencies).where(eq(tables.serviceDependencies.serviceId, serviceId));
        if (dependencies.length > 0) {
          await tx.insert(tables.serviceDependencies).values(dependencies.map((d) => ({ ...d, serviceId })));
        }
      }

      // Return the fully updated service
      return await tx.query.services.findFirst({
        where: eq(tables.services.id, serviceId),
        with: {
          ports: true,
          volumes: true,
          envVars: true,
          networks: true,
          dependencies: true,
        },
      });
    });

    return updatedService;
  } catch (error) {
    if (error instanceof Error) throw error;
    throw createError({ statusCode: 500, statusMessage: error instanceof Error ? error.message : "Failed to update service" });
  }
});
