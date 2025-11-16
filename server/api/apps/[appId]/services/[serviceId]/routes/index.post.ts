import { and, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId, serviceId } = await getValidatedRouterParams(event, ServiceParamsSchema.parseAsync);
  const body = await readValidatedBody(event, ServiceRouteCreateBodySchema.parseAsync);

  // Verify service belongs to app
  const [service] = await db
    .select()
    .from(tables.services)
    .where(
      and(
        eq(tables.services.id, serviceId),
        eq(tables.services.appId, appId)
      )
    )
    .limit(1);

  if (!service) {
    throw createError({
      statusCode: 404,
      statusMessage: "Service not found",
    });
  }

  // Create route
  const [route] = await db
    .insert(tables.serviceRoutes)
    .values({
      ...body,
      serviceId,
    })
    .returning();

  return route;
});

