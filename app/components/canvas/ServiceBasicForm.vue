<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import { useMutation, useQueryClient } from "@tanstack/vue-query";

const props = defineProps<{
  appId: string;
}>();

const emits = defineEmits<{
  success: [CreateServiceResponse];
}>();

const queryClient = useQueryClient();

const state = reactive<Partial<ServiceCreateBody>>({
  name: "",
  description: "",
});

const { mutate: create, isPending } = useMutation({
  mutationFn: (data: ServiceCreateBody) => createService(props.appId, data),
  onSuccess: (data) => {
    queryClient.invalidateQueries({ queryKey: ["apps", props.appId] });
    emits("success", data);
  },
});

const onSubmit = (event: FormSubmitEvent<ServiceCreateBody>) => {
  create(event.data);
};
</script>

<template>
  <UForm class="space-y-4" :schema="ServiceCreateBodySchema" :state="state" @submit="onSubmit">
    <UFormField label="Service Name" required>
      <UInput v-model="state.name" placeholder="my-service" required autofocus />
    </UFormField>

    <UFormField label="Description">
      <UTextarea v-model="state.description" placeholder="Optional description of your service" :rows="3" />
    </UFormField>

    <div class="flex justify-end gap-3">
      <UButton type="submit" color="primary" :loading="isPending">
        Create Service
      </UButton>
    </div>
  </UForm>
</template>
