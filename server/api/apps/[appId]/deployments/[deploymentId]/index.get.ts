import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId, deploymentId } = await getValidatedRouterParams(event, DeploymentParamsSchema.parseAsync);

  const deployment = await db.query.deploymentHistory.findFirst({
    where: eq(tables.deploymentHistory.id, deploymentId),
    with: {
      rollbackFrom: true,
    },
  });

  if (!deployment || deployment.appId !== appId) {
    throw createError({ statusCode: 404, statusMessage: "Deployment not found" });
  }

  return deployment;
});
