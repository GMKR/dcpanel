import { ilike } from "drizzle-orm";

export default eventHandler(async (event) => {
  const {page, limit, search} = await getValidatedQuery(event, PaginationQuerySchema.parseAsync);
  const where = search ? ilike(tables.apps.name, `%${search}%`) : undefined;
  const [apps, total] = await Promise.all([
    db.query.apps.findMany({
      limit,
      offset: (page - 1) * limit,
      where,
    }),
    db.$count(tables.apps, where),
  ]);
  return {
    results: apps,
    pagination: {
      page,
      limit,
      total,
    },
  }
});
