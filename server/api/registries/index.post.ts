import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const payload = await readValidatedBody(event, RegistryCreateBodySchema.parseAsync);

  // If this is set as default, unset other defaults
  if (payload.isDefault) {
    await db.update(tables.dockerRegistries)
      .set({ isDefault: false })
      .where(eq(tables.dockerRegistries.isDefault, true));
  }

  const registry = await db.insert(tables.dockerRegistries).values(payload).returning();
  return registry[0]!;
});
