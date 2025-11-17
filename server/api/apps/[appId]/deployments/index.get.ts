import { and, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);
  const { page, limit, status } = await getValidatedQuery(
    event,
    DeploymentHistoryListQuerySchema.parseAsync,
  );

  // Verify app exists
  const app = await db.query.apps.findFirst({
    where: eq(tables.apps.id, appId),
  });

  if (!app) {
    throw createError({ statusCode: 404, statusMessage: "App not found" });
  }

  const where = and(
    eq(tables.deploymentHistory.appId, appId),
    status ? eq(tables.deploymentHistory.status, status) : undefined,
  );

  const [deployments, total] = await Promise.all([
    db.query.deploymentHistory.findMany({
      where,
      limit,
      offset: (page - 1) * limit,
      orderBy: (deploymentHistory, { desc }) => [desc(deploymentHistory.version)],
    }),
    db.$count(tables.deploymentHistory, where),
  ]);

  return {
    results: deployments,
    pagination: {
      page,
      limit,
      total,
    },
  };
});
