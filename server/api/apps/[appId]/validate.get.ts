import { eq } from "drizzle-orm";


export default eventHandler(async (event) => {
  const { appId } = await getValidatedRouterParams(event, AppParamsSchema.parseAsync);

  try {
    // Fetch app with all relations
    const app = await db.query.apps.findFirst({
      where: eq(tables.apps.id, appId),
      with: {
        services: {
          with: {
            ports: true,
            volumes: true,
            envVars: true,
            networks: true,
            dependencies: true,
            routes: true,
          },
        },
      },
    });

    if (!app) {
      throw createError({ statusCode: 404, statusMessage: "App not found" });
    }

    // Run validations
    const validation = validateAppForDeployment(app);
    const circularCheck = checkCircularDependencies(app);

    const allErrors = [...validation.errors, ...circularCheck.errors];

    return {
      valid: validation.valid && circularCheck.valid,
      errors: allErrors,
    };
  } catch (error) {
    if (error instanceof Error) throw error;
    throw createError({ statusCode: 500, statusMessage: error instanceof Error ? error.message : "Validation failed" });
  }
});
