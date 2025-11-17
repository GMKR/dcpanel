import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const {appId} = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);
  const { page, limit } = await getValidatedQuery(event, PaginationQuerySchema.parseAsync);

  // Verify app exists
  const app = await db.query.apps.findFirst({
    where: eq(tables.apps.id, appId),
  });

  if (!app) {
    throw createError({ statusCode: 404, statusMessage: "App not found" });
  }

  const where = eq(tables.secrets.appId, appId);

  const [secrets, total] = await Promise.all([
    db.query.secrets.findMany({
      where,
      limit,
      offset: (page - 1) * limit,
      orderBy: (secrets, { desc }) => [desc(secrets.createdAt)],
      columns: {
        id: true,
        appId: true,
        key: true,
        version: true,
        createdAt: true,
        updatedAt: true,
        // Exclude value for security
      },
    }),
    db.$count(tables.secrets, where),
  ]);

  return {
    results: secrets,
    pagination: {
      page,
      limit,
      total,
    },
  };
});
