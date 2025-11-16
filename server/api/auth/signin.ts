export default eventHandler(async (event) => {
  const body = await readValidatedBody(event, AuthSignInBodySchema.parse);
  const runtimeConfig = useRuntimeConfig();

  if (body.username !== runtimeConfig.auth.user.username || body.password !== runtimeConfig.auth.user.password) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' });
  }

  await setUserSession(event, {
    user: {
      username: runtimeConfig.auth.user.username,
    },
    loggedInAt: new Date(),
  })
})
