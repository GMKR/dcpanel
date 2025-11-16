import { z } from "zod";

const CleanupBodySchema = z.object({
  containerIds: z.array(z.string()).min(1, "At least one container ID is required"),
});

export default eventHandler(async (event) => {
  const { containerIds } = await readValidatedBody(event, CleanupBodySchema.parse);

  const result = await removeOrphanContainers(containerIds);
  return result;
});
