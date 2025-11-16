<script setup lang='ts'>


const {fetch: fetchUserSession} = useUserSession()

const handleSuccess = async (_data: SignInResponse) => {
  await fetchUserSession();
  navigateTo({ name: 'apps' });
}
</script>


<template>
  <UCard class="w-full max-w-md">
    <template #header>
      <h1 class="text-2xl font-bold">Sign In</h1>
    </template>
    <AuthSignInForm @success="handleSuccess" />
  </UCard>
</template>
