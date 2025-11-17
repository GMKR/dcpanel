export default defineEventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);

  // Create event stream
  const eventStream = createEventStream(event);

  let cleanup: (() => void) | undefined;

  try {
    // Start streaming logs
    cleanup = await streamAppLogs(
      appId,
      async (data) => {
        // Push log data to client
        await eventStream.push(data);
      },
    );

    // Handle client disconnect
    eventStream.onClosed(async () => {
      if (cleanup) {
        cleanup();
      }
      await eventStream.close();
    });

    return eventStream.send();
  } catch (error) {
    if (cleanup) {
      cleanup();
    }
    await eventStream.close();

    throw createError({
      statusCode: 500,
      statusMessage: error instanceof Error ? error.message : "Failed to stream logs",
    });
  }
});
