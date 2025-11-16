import { and, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId, serviceId, routeId } = await getValidatedRouterParams(event, ServiceRouteParamsSchema.parseAsync);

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

  // Get the app to check if it's running
  const app = await db.query.apps.findFirst({
    where: eq(tables.apps.id, appId),
  });

  // If the app is running, redeploy to update Traefik routing configuration
  if (app?.status === "running") {
    try {
      await deployApp(appId);
    } catch (deployError) {
      console.error("Failed to redeploy app after route deletion:", deployError);
      // Don't throw error - route is already deleted from DB
      // User can manually redeploy if needed
    }
  }

  return { success: true };
});

