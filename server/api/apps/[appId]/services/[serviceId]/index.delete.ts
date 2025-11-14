
import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { serviceId } = await getValidatedRouterParams(event, ServiceParamsSchema.parseAsync);

  try {
    const [deletedService] = await db
      .delete(tables.services)
      .where(eq(tables.services.id, serviceId))
      .returning();

    if (!deletedService) {
      throw createError({ statusCode: 404, statusMessage: "Service not found" });
    }

    return { success: true, id: deletedService.id };
  } catch (error) {
    if (error instanceof Error) throw error;
    const message = error instanceof Error ? error.message : "Failed to delete service";
    throw createError({ statusCode: 500, statusMessage: message });
  }
});
