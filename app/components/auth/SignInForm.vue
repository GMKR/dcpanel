<script setup lang='ts'>
import type { FormSubmitEvent } from '@nuxt/ui';
import { useMutation } from '@tanstack/vue-query';


const state = reactive<AuthSignInBody>({
  username: "",
  password: "",
});

const emits = defineEmits<{
  success: [SignInResponse];
}>()

const {mutate: signInMutation, isPending} = useMutation({
  mutationFn: (data: AuthSignInBody) => signIn(data),
  onSuccess: (data) => {
    emits("success", data);
  },
});



const onSubmit = (event: FormSubmitEvent<AuthSignInBody>) => {
  signInMutation(event.data);
}
</script>


<template>
  <UForm class="space-y-4" :schema="AuthSignInBodySchema" :state="state" @submit="onSubmit">
    <UFormField label="Username" required>
      <UInput v-model="state.username" required type="text" />
      </UFormField>
      
    <UFormField label="Password" required>
      <UInput v-model="state.password" required type="password" />
      </UFormField>
    <div class="flex justify-end">
      <UButton type="submit" color="primary" :loading="isPending">Sign In</UButton>
    </div>
  </UForm>
</template>
