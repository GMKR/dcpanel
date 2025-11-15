import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);
  const payload = await readValidatedBody(event, AppUpdateBodySchema.parseAsync);

  try {
    const app = await db.update(tables.apps).set(payload).where(eq(tables.apps.id, appId)).returning();
    return app[0]!;
  } catch (error) {
    if (error instanceof Error) throw error;
    throw createError({ statusCode: 500, statusMessage: error instanceof Error ? error.message : "Failed to update app" });
  }
});
