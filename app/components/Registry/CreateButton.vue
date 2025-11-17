<script setup lang="ts">
const isModalOpen = ref(false);

const emits = defineEmits<{
  success: [RegistryCreateResponse];
}>();

function handleSuccess(registry: RegistryCreateResponse) {
  emits("success", registry);
  isModalOpen.value = false;
}

defineOptions({
  inheritAttrs: false,
});
</script>

<template>
  <UButton
    label="Add Registry"
    icon="i-lucide-plus"
    v-bind="$attrs"
    @click="isModalOpen = true"
  />
  <UModal
    v-model:open="isModalOpen"
    title="Add Docker Registry"
    description="Configure a new Docker registry for pulling images"
  >
    <template #body>
      <RegistryForm @success="handleSuccess" />
    </template>
  </UModal>
</template>
