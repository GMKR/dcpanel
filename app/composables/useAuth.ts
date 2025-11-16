export const signIn = (data: AuthSignInBody) => {
  return $fetch('/api/auth/signin', {
    method: 'POST',
    body: data
  })
}

export type SignInResponse = Awaited<ReturnType<typeof signIn>>;
