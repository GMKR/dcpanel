<script setup lang="ts">
const model = defineModel<Partial<ServiceConfigureBody>>();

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

    <UFormField label="Restart Policy">
      <USelectMenu v-model="model.restartPolicy" :items="restartPolicyOptions" value-key="value" />
    </UFormField>

    <UFormField label="Command (optional)">
      <UInput v-model="model.command" placeholder="npm start" />
    </UFormField>
  </div>
</template>