<script setup lang="ts">
const model = defineModel<Partial<ServiceConfigureBody>>({ default: () => ({}) });

const pullPolicyOptions = [
  { label: "Always", value: "always", description: "Always pull image from registry" },
  { label: "Missing", value: "missing", description: "Pull if image not present locally (recommended)" },
  { label: "If Not Present", value: "if_not_present", description: "Pull if image not present locally" },
  { label: "Never", value: "never", description: "Never pull, use local image only" },
];

const restartPolicyOptions = [
  { label: "No", value: "no" },
  { label: "Always", value: "always" },
  { label: "On Failure", value: "on-failure" },
  { label: "Unless Stopped", value: "unless-stopped" },
];
</script>

<template>
  <div class="space-y-4">
    <h3 class="text-sm font-semibold text-highlighted">Basic Information</h3>

    <UFormField label="Service Name" required>
      <UInput v-model="model.name" placeholder="my-service" required />
    </UFormField>

    <UFormField label="Docker Image" required>
      <UInput v-model="model.image" placeholder="nginx:latest" required />
    </UFormField>

    <UFormField label="Docker Registry (optional)">
      <RegistrySelect v-model="model.registryId" placeholder="Select a registry (uses default if not set)" />
    </UFormField>

    <UFormField label="Pull Policy">
      <USelectMenu v-model="model.pullPolicy" :items="pullPolicyOptions" value-key="value">
        <template #item="{ item }">
          <div class="flex flex-col">
            <span class="font-medium">{{ item.label }}</span>
            <span class="text-xs text-muted">{{ item.description }}</span>
          </div>
        </template>
      </USelectMenu>
    </UFormField>

    <UFormField label="Restart Policy">
      <USelectMenu v-model="model.restartPolicy" :items="restartPolicyOptions" value-key="value" />
    </UFormField>

    <UFormField label="Command (optional)">
      <UInput v-model="model.command" placeholder="npm start" />
    </UFormField>
  </div>
</template>