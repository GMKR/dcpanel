import { eq, ilike } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { page, limit, search, registryType } = await getValidatedQuery(event, RegistryListQuerySchema.parseAsync);

  const conditions = [];
  if (search) {
    conditions.push(ilike(tables.dockerRegistries.name, `%${search}%`));
  }
  if (registryType) {
    conditions.push(eq(tables.dockerRegistries.registryType, registryType));
  }

  const where = conditions.length > 0 ? conditions.length === 1 ? conditions[0] : undefined : undefined;

  const [registries, total] = await Promise.all([
    db.query.dockerRegistries.findMany({
      limit,
      offset: (page - 1) * limit,
      where,
    }),
    db.$count(tables.dockerRegistries, where),
  ]);

  return {
    results: registries,
    pagination: {
      page,
      limit,
      total,
    },
  };
});
