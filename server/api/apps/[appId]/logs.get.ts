

export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);

  const query = getQuery(event);
  const tail = query.tail ? parseInt(query.tail as string) : undefined;

  try {
    const logs = await getAppLogs(appId, { tail });
    return { logs };
  } catch (error) {
    if (error instanceof Error) throw error;
    throw createError({ statusCode: 500, statusMessage: error instanceof Error ? error.message : "Failed to get logs" });
  }
});
