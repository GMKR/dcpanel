import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const registryId = getRouterParam(event, "registryId");
  const payload = await readValidatedBody(event, RegistryUpdateBodySchema.parseAsync);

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

  // If this is set as default, unset other defaults
  if (payload.isDefault) {
    await db.update(tables.dockerRegistries)
      .set({ isDefault: false })
      .where(eq(tables.dockerRegistries.isDefault, true));
  }

  const updated = await db.update(tables.dockerRegistries)
    .set(payload)
    .where(eq(tables.dockerRegistries.id, registryId!))
    .returning();

  return updated[0]!;
});
