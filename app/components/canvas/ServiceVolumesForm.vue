<script setup lang="ts">
const model = defineModel<ServiceConfigureBody["volumes"]>();

const addVolume = () => {
  model.value = model.value || [];
  model.value.push({
    name: "",
    type: "volume",
    target: "",
    readOnly: false,
  });
};

const removeVolume = (index: number) => {
  model.value?.splice(index, 1);
};

const volumeTypeOptions = [
  { label: "Volume", value: "volume" },
  { label: "Bind", value: "bind" },
  { label: "tmpfs", value: "tmpfs" },
];
</script>

<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center">
      <h3 class="text-sm font-semibold text-highlighted">Volumes</h3>
      <UButton size="xs" color="neutral" variant="subtle" icon="i-lucide-plus" @click="addVolume">
        Add Volume
      </UButton>
    </div>

    <div v-if="!model || model.length === 0" class="text-center py-6 text-muted text-sm">
      No volumes configured. Click "Add Volume" to mount volumes.
    </div>

    <div v-for="(volume, index) in model" :key="index" class="space-y-3 p-4 border border-default rounded-lg">
      <div class="flex justify-between items-start">
        <div class="flex gap-2 flex-1">
          <UFormField label="Name" class="flex-1">
            <UInput v-model="volume.name" placeholder="data" />
          </UFormField>
          <UFormField label="Type" class="w-32">
            <USelectMenu v-model="volume.type" :items="volumeTypeOptions" value-key="value" />
          </UFormField>
        </div>
        <UButton
          size="sm"
          color="error"
          variant="subtle"
          icon="i-lucide-trash-2"
          @click="removeVolume(index)"
        />
      </div>
      <div class="flex gap-2">
        <UFormField label="Source" class="flex-1">
          <UInput v-model="volume.source" placeholder="/host/path or volume-name" />
        </UFormField>
        <UFormField label="Target" class="flex-1">
          <UInput v-model="volume.target" placeholder="/container/path" />
        </UFormField>
        <UFormField label="Read Only" class="w-24">
          <UCheckbox v-model="volume.readOnly" class="mt-2" />
        </UFormField>
      </div>
    </div>
  </div>
</template>