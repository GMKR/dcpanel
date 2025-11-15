

export default eventHandler(async (event) => {
  const payload = await readValidatedBody(event, AppCreateBodySchema.parseAsync);


  const app = await db.insert(tables.apps).values(payload).returning();
  return app[0]!
});
