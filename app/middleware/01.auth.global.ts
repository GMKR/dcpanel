
export default defineNuxtRouteMiddleware((to) => {
  const ignoreAuth = to.matched.some(route => route.meta.ignoreAuth);
  console.log(ignoreAuth);
  const {loggedIn, user} = useUserSession();
  if (!ignoreAuth) {
    if (!loggedIn.value || !user.value) {
      return navigateTo({
        name: 'auth-signin'
      });
    }
  } else {
    if (loggedIn.value && user.value) {
      return navigateTo({
        name: 'apps'
      });
    }
  }
})
