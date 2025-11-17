import { and, eq } from "drizzle-orm";

export default eventHandler(async (event) => {
  const {appId} = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);
  const body = await readValidatedBody(event, SecretCreateBodySchema.parseAsync);

  // Verify app exists
  const app = await db.query.apps.findFirst({
    where: eq(tables.apps.id, appId),
  });

  if (!app) {
    throw createError({ statusCode: 404, statusMessage: "App not found" });
  }

  // Check if secret with this key already exists
  const existingSecret = await db.query.secrets.findFirst({
    where: and(
      eq(tables.secrets.appId, appId),
      eq(tables.secrets.key, body.key),
    ),
  });

  if (existingSecret) {
    throw createError({
      statusCode: 409,
      statusMessage: "Secret with this key already exists",
    });
  }

  // Encrypt the secret value
  const encryptedValue = encryptSecret(body.value);

  // Create secret
  const [secret] = await db
    .insert(tables.secrets)
    .values({
      appId,
      key: body.key,
      value: encryptedValue,
      version: 1,
    })
    .returning({
      id: tables.secrets.id,
      appId: tables.secrets.appId,
      key: tables.secrets.key,
      version: tables.secrets.version,
      createdAt: tables.secrets.createdAt,
      updatedAt: tables.secrets.updatedAt,
    });

  return secret;
});
