<script setup lang="ts">
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import type { FormSubmitEvent } from "@nuxt/ui";

const props = defineProps<{
  registry?: RegistryListItem;
}>();

const state = reactive<Partial<RegistryCreateBody | RegistryUpdateBody>>({
  name: props.registry?.name || undefined,
  registryType: props.registry?.registryType || undefined,
  registryUrl: props.registry?.registryUrl || undefined,
  username: props.registry?.username || undefined,
  password: undefined,
  email: props.registry?.email || undefined,
  isDefault: props.registry?.isDefault || false,
});

const validationSchema = computed(() => {
  return props.registry ? RegistryUpdateBodySchema : RegistryCreateBodySchema;
});

const emits = defineEmits<{
  success: [RegistryCreateResponse | RegistryUpdateResponse];
}>();

const queryClient = useQueryClient();
const toast = useToast();

const { mutate, isPending } = useMutation({
  mutationFn: (data: RegistryCreateBody | RegistryUpdateBody) => {
    if (props.registry && props.registry.id) {
      return updateRegistry(props.registry.id, data);
    }
    return createRegistry(data as RegistryCreateBody);
  },
  onSuccess: (registry) => {
    toast.add({
      title: props.registry ? "Registry updated" : "Registry created",
      color: "success",
    });
    queryClient.invalidateQueries({ queryKey: ["registries"] });
    emits("success", registry);
  },
  onError: (error: Error) => {
    toast.add({
      title: "Error",
      description: error.message,
      color: "error",
    });
  },
});

const onSubmit = (event: FormSubmitEvent<RegistryCreateBody | RegistryUpdateBody>) => {
  mutate(event.data);
};

const registryTypeOptions = [
  { label: "Docker Hub", value: "docker_hub", description: "Official Docker registry" },
  { label: "GitHub Container Registry", value: "github", description: "GitHub Packages (ghcr.io)" },
  { label: "AWS ECR", value: "aws_ecr", description: "Amazon Elastic Container Registry" },
  { label: "Google GCR", value: "google_gcr", description: "Google Container Registry" },
  { label: "Azure ACR", value: "azure_acr", description: "Azure Container Registry" },
  { label: "Custom", value: "custom", description: "Custom registry URL" },
];

const registryUrlPlaceholder = computed(() => {
  switch (state.registryType) {
    case "docker_hub":
      return "registry.hub.docker.com";
    case "github":
      return "ghcr.io";
    case "aws_ecr":
      return "123456789012.dkr.ecr.us-east-1.amazonaws.com";
    case "google_gcr":
      return "gcr.io";
    case "azure_acr":
      return "myregistry.azurecr.io";
    default:
      return "registry.example.com";
  }
});
</script>

<template>
  <UForm :state="state" :schema="validationSchema" class="space-y-4" @submit="onSubmit">
    <UFormField label="Name" required name="name">
      <UInput v-model="state.name" placeholder="My Registry" required />
    </UFormField>

    <UFormField label="Registry Type" required name="registryType">
      <USelectMenu v-model="state.registryType" :items="registryTypeOptions" value-key="value" required>
        <template #item="{ item }">
          <div class="flex flex-col">
            <span class="font-medium">{{ item.label }}</span>
            <span class="text-xs text-muted">{{ item.description }}</span>
          </div>
        </template>
      </USelectMenu>
    </UFormField>

    <UFormField label="Registry URL" required name="registryUrl">
      <UInput v-model="state.registryUrl" :placeholder="registryUrlPlaceholder" required />
    </UFormField>

    <UFormField label="Username" name="username">
      <UInput v-model="state.username" placeholder="username" />
    </UFormField>

    <UFormField :label="props.registry ? 'Password (leave empty to keep current)' : 'Password'" name="password">
      <UInput v-model="state.password" type="password" placeholder="••••••••" />
    </UFormField>

    <UFormField label="Email (optional)" name="email">
      <UInput v-model="state.email" type="email" placeholder="email@example.com" />
    </UFormField>

    <UFormField name="isDefault">
      <div class="flex items-center gap-2">
        <UCheckbox v-model="state.isDefault" />
        <label class="text-sm text-default">Set as default registry</label>
      </div>
    </UFormField>

    <div class="flex justify-end gap-3 pt-4">
      <UButton
        type="submit"
        :loading="isPending"
        :label="props.registry ? 'Update Registry' : 'Create Registry'"
        color="primary"
      />
    </div>
  </UForm>
</template>
