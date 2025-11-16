import { and, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId, serviceId, routeId } = await getValidatedRouterParams(event, ServiceRouteParamsSchema.parseAsync);
  const body = await readValidatedBody(event, ServiceRouteUpdateBodySchema.parseAsync);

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

  // Update route
  const [route] = await db
    .update(tables.serviceRoutes)
    .set({
      ...body,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(tables.serviceRoutes.id, routeId),
        eq(tables.serviceRoutes.serviceId, serviceId)
      )
    )
    .returning();

  if (!route) {
    throw createError({
      statusCode: 404,
      statusMessage: "Route not found",
    });
  }

  return route;
});

