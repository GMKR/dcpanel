import { eq } from "drizzle-orm";


export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);

  try {
    const app = await db.query.apps.findFirst({
      where: eq(tables.apps.id, appId),
      columns: {
        id: true,
        name: true,
        status: true,
        lastDeployedAt: true,
        lastError: true,
      },
    });

    if (!app) {
      throw createError({ statusCode: 404, statusMessage: "App not found" });
    }

    return app;
  } catch (error) {
    if (error instanceof Error) throw error;
    throw createError({ statusCode: 500, statusMessage: error instanceof Error ? error.message : "Failed to get app status" });
  }
});
