<script setup lang="ts">
const model = defineModel<ServiceConfigureBody["envVars"]>();

const addEnvVar = () => {
  model.value = model.value || [];
  model.value.push({
    key: "",
    value: "",
    isSecret: false,
  });
};

const removeEnvVar = (index: number) => {
  model.value?.splice(index, 1);
};
</script>

<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center">
      <h3 class="text-sm font-semibold text-highlighted">Environment Variables</h3>
      <UButton size="xs" color="neutral" variant="subtle" icon="i-lucide-plus" @click="addEnvVar">
        Add Variable
      </UButton>
    </div>

    <div v-if="!model || model.length === 0" class="text-center py-6 text-muted text-sm">
      No environment variables configured. Click "Add Variable" to set environment variables.
    </div>

    <div v-for="(envVar, index) in model" :key="index" class="flex gap-2 items-start p-3 border border-default rounded-lg">
      <UFormField label="Key" class="flex-1">
        <UInput v-model="envVar.key" placeholder="DATABASE_URL" />
      </UFormField>
      <UFormField label="Value" class="flex-1">
        <UInput 
          v-model="envVar.value" 
          placeholder="postgres://..." 
          :type="envVar.isSecret ? 'password' : 'text'" 
        />
      </UFormField>
      <UFormField label="Secret" class="w-20">
        <UCheckbox v-model="envVar.isSecret" class="mt-2" />
      </UFormField>
      <UButton
        size="sm"
        color="error"
        variant="subtle"
        icon="i-lucide-trash-2"
        class="mt-6"
        @click="removeEnvVar(index)"
      />
    </div>
  </div>
</template>