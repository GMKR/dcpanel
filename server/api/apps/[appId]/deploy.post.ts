export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);

  try {
    const result = await deployApp(appId);
    return result;
  } catch (error) {
    if (error instanceof Error) throw error;
    throw createError({ statusCode: 500, statusMessage: error instanceof Error ? error.message : "Deployment failed" });
  }
});
