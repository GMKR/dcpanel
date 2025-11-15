import { and, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { serviceId, routeId } = await getValidatedRouterParams(event, ServiceRouteParamsSchema.parseAsync);

  // Delete route
  const [route] = await db
    .delete(tables.serviceRoutes)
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

  return { success: true };
});
