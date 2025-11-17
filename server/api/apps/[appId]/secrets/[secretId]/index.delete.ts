import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId, secretId } = await getValidatedRouterParams(event, SecretParamsSchema.parseAsync);

  // Verify secret exists and belongs to app
  const existingSecret = await db.query.secrets.findFirst({
    where: eq(tables.secrets.id, secretId),
  });

  if (!existingSecret || existingSecret.appId !== appId) {
    throw createError({ statusCode: 404, statusMessage: "Secret not found" });
  }

  // Delete secret (cascade will delete versions)
  await db.delete(tables.secrets).where(eq(tables.secrets.id, secretId));

  return { success: true };
});
