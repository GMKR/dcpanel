export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);
  const payload = await readValidatedBody(event, ServiceCreateBodySchema.parseAsync);

  const { ports, volumes, envVars, networks, dependencies, ...serviceData } = payload;

  try {
    const newService = await db.transaction(async (tx) => {
      const [service] = await tx
        .insert(tables.services)
        .values({
          appId,
          name: serviceData.name,
          command: serviceData.command,
          restartPolicy: serviceData.restartPolicy,
          limits: serviceData.limits,
          healthCheck: serviceData.healthCheck,
        })
        .returning();

      if (ports && ports.length > 0) {
        await tx.insert(tables.servicePorts).values(
          ports.map((p) => ({
            serviceId: service!.id,
            containerPort: p.containerPort,
            hostPort: p.hostPort,
            protocol: p.protocol as ContainerPortProtocol,
          }))
        );
      }

      if (volumes && volumes.length > 0) {
        await tx.insert(tables.serviceVolumes).values(
          volumes.map((v) => ({
            serviceId: service!.id,
            name: v.name,
            target: v.target,
            readOnly: v.readOnly,
            type: v.type as ContainerVolumeType,
            source: v.source,
          }))
        );
      }

      if (envVars && envVars.length > 0) {
        await tx.insert(tables.serviceEnvVars).values(
          envVars.map((e) => ({
            ...e,
            serviceId: service!.id,
          }))
        );
      }

      if (networks && networks.length > 0) {
        await tx.insert(tables.serviceNetworks).values(
          networks.map((n) => ({
            serviceId: service!.id,
            networkName: n.networkName,
          }))
        );
      }

      if (dependencies && dependencies.length > 0) {
        await tx.insert(tables.serviceDependencies).values(
          dependencies.map((d) => ({
            ...d,
            serviceId: service!.id,
          }))
        );
      }

      return service;
    });

    return newService;
  } catch (error) {
    if (error instanceof Error) throw error;
    const message = error instanceof Error ? error.message : "Failed to create service";
    throw createError({ statusCode: 500, statusMessage: message });
  }
});
