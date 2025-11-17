import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const registryId = getRouterParam(event, "registryId");

  // Check if registry exists
  const existing = await db.query.dockerRegistries.findFirst({
    where: eq(tables.dockerRegistries.id, registryId!),
  });

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: "Registry not found",
    });
  }

  await db.delete(tables.dockerRegistries)
    .where(eq(tables.dockerRegistries.id, registryId!));

  return { success: true };
});
