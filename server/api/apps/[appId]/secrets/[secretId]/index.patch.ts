import { eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const { appId, secretId } = await getValidatedRouterParams(event, SecretParamsSchema.parseAsync);
  const body = await readValidatedBody(event, SecretUpdateBodySchema.parse);

  // Verify secret exists and belongs to app
  const existingSecret = await db.query.secrets.findFirst({
    where: eq(tables.secrets.id, secretId),
  });

  if (!existingSecret || existingSecret.appId !== appId) {
    throw createError({ statusCode: 404, statusMessage: "Secret not found" });
  }

  // Archive current version
  await db.insert(tables.secretVersions).values({
    secretId,
    value: existingSecret.value,
    version: existingSecret.version,
  });

  // Encrypt new value
  const encryptedValue = encryptSecret(body.value);
  const newVersion = existingSecret.version + 1;

  // Update secret with new version
  const [updatedSecret] = await db
    .update(tables.secrets)
    .set({
      value: encryptedValue,
      version: newVersion,
      updatedAt: new Date(),
    })
    .where(eq(tables.secrets.id, secretId))
    .returning({
      id: tables.secrets.id,
      appId: tables.secrets.appId,
      key: tables.secrets.key,
      version: tables.secrets.version,
      createdAt: tables.secrets.createdAt,
      updatedAt: tables.secrets.updatedAt,
    });

  return updatedSecret;
});
