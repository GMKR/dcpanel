import { and, desc, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId, serviceId } = await getValidatedRouterParams(event, ServiceParamsSchema.parseAsync);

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

  const routes = await db
    .select()
    .from(tables.serviceRoutes)
    .where(eq(tables.serviceRoutes.serviceId, serviceId))
    .orderBy(desc(tables.serviceRoutes.priority));

  return routes;
});

