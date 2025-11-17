import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const registryId = getRouterParam(event, "registryId");

  const registry = await db.query.dockerRegistries.findFirst({
    where: eq(tables.dockerRegistries.id, registryId!),
  });

  if (!registry) {
    throw createError({
      statusCode: 404,
      statusMessage: "Registry not found",
    });
  }

  return registry;
});
