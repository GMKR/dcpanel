<script setup lang="ts">
const model = defineModel<ServiceConfigureBody["ports"]>();

const addPort = () => {
  model.value = model.value || [];
  model.value.push({
    containerPort: 8080,
    protocol: "tcp",
  });
};

const removePort = (index: number) => {
  model.value?.splice(index, 1);
};

const protocolOptions = [
  { label: "TCP", value: "tcp" },
  { label: "UDP", value: "udp" },
];
</script>

<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center">
      <h3 class="text-sm font-semibold text-highlighted">Ports</h3>
      <UButton size="xs" color="neutral" variant="subtle" icon="i-lucide-plus" @click="addPort">
        Add Port
      </UButton>
    </div>

    <div v-if="!model || model.length === 0" class="text-center py-6 text-muted text-sm">
      No ports configured. Click "Add Port" to expose ports.
    </div>

    <div v-for="(port, index) in model" :key="index" class="flex gap-2 items-start p-3 border border-default rounded-lg">
      <UFormField label="Container Port" class="flex-1">
        <UInput v-model.number="port.containerPort" type="number" min="1" max="65535" />
      </UFormField>
      <UFormField label="Host Port" class="flex-1">
        <UInput v-model.number="port.hostPort" type="number" min="1" max="65535" placeholder="Auto" />
      </UFormField>
      <UFormField label="Protocol" class="w-24">
        <USelectMenu v-model="port.protocol" :items="protocolOptions" value-key="value" />
      </UFormField>
      <UButton
        size="sm"
        color="error"
        variant="subtle"
        icon="i-lucide-trash-2"
        class="mt-6"
        @click="removePort(index)"
      />
    </div>
  </div>
</template>