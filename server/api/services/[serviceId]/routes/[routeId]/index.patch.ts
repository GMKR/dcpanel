import { and, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { serviceId, routeId } = await getValidatedRouterParams(event, ServiceRouteParamsSchema.parseAsync);
  const body = await readValidatedBody(event, ServiceRouteUpdateBodySchema.parseAsync);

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
