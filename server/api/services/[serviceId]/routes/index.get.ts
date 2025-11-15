import { desc, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { serviceId } = await getValidatedRouterParams(event, ServiceParamsSchema.parseAsync);

  const routes = await db
    .select()
    .from(tables.serviceRoutes)
    .where(eq(tables.serviceRoutes.serviceId, serviceId))
    .orderBy(desc(tables.serviceRoutes.priority));

  return routes;
});
