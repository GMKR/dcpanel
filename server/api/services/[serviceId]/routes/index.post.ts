import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { serviceId } = await getValidatedRouterParams(event, ServiceParamsSchema.parseAsync);
  const body = await readValidatedBody(event, ServiceRouteCreateBodySchema.parseAsync);

  // Verify service exists
  const [service] = await db
    .select()
    .from(tables.services)
    .where(eq(tables.services.id, serviceId))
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
