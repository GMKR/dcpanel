import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);

  try {
    const app = await db.query.apps.findFirst({
      where: eq(tables.apps.id, appId),
      with: {
        services: {
          with: {
            ports: true,
            volumes: true,
            envVars: true,
            networks: true,
            dependencies: true,
            routes: true,
          },
        },
      },
    });

    if (!app) {
      throw createError({ statusCode: 404, statusMessage: "App not found" });
    }

    return app;
  } catch (error) {
    if (error instanceof Error) throw error;
    throw createError({ statusCode: 500, statusMessage: "Failed to get app" });
  }
});
