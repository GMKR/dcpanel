

const publicRoutes = [
  '/api/auth/signin',
  '/api/health',
  "/api/_nuxt_icon"
]

const isPublicRoute = (path: string) => {
  return publicRoutes.includes(path);
}

export default defineEventHandler(async (event) => {
  const currentPath = event.path;
  if (event.path.startsWith('/api/')) {
    if (!isPublicRoute(currentPath)) {
      const session = await getUserSession(event);
      if (!session) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
      }
      event.context.userId = session.userId;
    }
  }
})
