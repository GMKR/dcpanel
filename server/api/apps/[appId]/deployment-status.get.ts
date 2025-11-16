import { z } from "zod";

const ParamsSchema = z.object({
  appId: z.string(),
});

export default eventHandler(async (event) => {
  const params = await getValidatedRouterParams(event, ParamsSchema.parse);

  const result = await checkForUndeployedChanges(params.appId);

  return result;
});
