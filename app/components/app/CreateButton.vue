<script setup lang="ts">
const isModalOpen = ref(false);

const emits = defineEmits<{
  success: [AppCreateResponse | AppUpdateResponse];
}>();

function handleSuccess(data: AppCreateResponse | AppUpdateResponse) {
  emits("success", data);
  isModalOpen.value = false;
}

defineOptions({
  inheritAttrs: false,
});
</script>

<template>
  <UButton
    v-bind="$attrs"
    icon="i-heroicons-plus"
    @click="isModalOpen = true"
  >
    New Application
  </UButton>

  <UModal v-model:open="isModalOpen" title="Create Application" description="Create a new application">
    <template #body>
      <AppForm @success="handleSuccess" />
    </template>
  </UModal>
</template>
