
import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId, serviceId } = await getValidatedRouterParams(event, ServiceParamsSchema.parseAsync);

  try {
    // Delete the service from the database
    const [deletedService] = await db
      .delete(tables.services)
      .where(eq(tables.services.id, serviceId))
      .returning();

    if (!deletedService) {
      throw createError({ statusCode: 404, statusMessage: "Service not found" });
    }

    // Get the app to check if it's running
    const app = await db.query.apps.findFirst({
      where: eq(tables.apps.id, appId),
    });

    // If the app is running, redeploy to remove the service container
    if (app?.status === "running") {
      try {
        await deployApp(appId);
      } catch (deployError) {
        console.error("Failed to redeploy app after service deletion:", deployError);
        // Don't throw error - service is already deleted from DB
        // User can manually redeploy if needed
      }
    }

    return { success: true, id: deletedService.id };
  } catch (error) {
    if (error instanceof Error) throw error;
    const message = error instanceof Error ? error.message : "Failed to delete service";
    throw createError({ statusCode: 500, statusMessage: message });
  }
});
