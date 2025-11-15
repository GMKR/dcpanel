export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);
  const payload = await readValidatedBody(event, ServiceCreateBodySchema.parseAsync);

  try {
    const [service] = await db.insert(tables.services).values({
      appId,
      name: payload.name,
      description: payload.description,
    }).returning();

    return service;
  } catch (error) {
    if (error instanceof Error) throw error;
    const message = error instanceof Error ? error.message : "Failed to create service";
    throw createError({ statusCode: 500, statusMessage: message });
  }
});
