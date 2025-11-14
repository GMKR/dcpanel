<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import { useMutation, useQueryClient } from "@tanstack/vue-query";

const props = defineProps<{
  app?: AppsListResponse["results"][number];
}>();

const emits = defineEmits<{
  success: [AppCreateResponse | AppUpdateResponse];
}>();

const queryClient = useQueryClient();

const state = reactive<Partial<AppCreateBody | AppUpdateBody>>({
  name: props.app?.name || "",
  description: props.app?.description || "",
});

const validationSchema = computed(() => {
  return props.app ? AppUpdateBodySchema : AppCreateBodySchema;
});

const { mutate: create, isPending: isCreating } = useMutation({
  mutationFn: (data: AppCreateBody) => createApp(data),
  onSuccess: (data) => {
    queryClient.invalidateQueries({ queryKey: ["apps"] });
    emits("success", data);
  },
});

const { mutate: update, isPending: isUpdating } = useMutation({
  mutationFn: (data: AppUpdateBody) => {
    if (!props.app) throw new Error("No app to update");
    return updateApp(props.app.id, data);
  },
  onSuccess: (data) => {
    queryClient.invalidateQueries({ queryKey: ["apps"] });
    queryClient.invalidateQueries({ queryKey: ["apps", props.app?.id] });
    emits("success", data);
  },
});

const onSubmit = (event: FormSubmitEvent<AppCreateBody | AppUpdateBody>) => {
  if (props.app) {
    update(event.data);
  } else {
    create(event.data as AppCreateBody);
  }
};

const isPending = computed(() => isCreating.value || isUpdating.value);
</script>

<template>
  <UForm class="space-y-4" :schema="validationSchema" :state="state" @submit="onSubmit">
    <UFormField label="Application Name" required>
      <UInput
        v-model="state.name"
        placeholder="my-awesome-app"
        required
        autofocus
      />
    </UFormField>

    <UFormField label="Description (optional)">
      <UTextarea
        v-model="state.description"
        placeholder="A brief description of your application"
        :rows="3"
      />
    </UFormField>

    <div class="flex justify-end">
      <UButton
        type="submit"
        color="primary"
        :loading="isPending"
      >
        {{ app ? "Update Application" : "Create Application" }}
      </UButton>
    </div>
  </UForm>
</template>
