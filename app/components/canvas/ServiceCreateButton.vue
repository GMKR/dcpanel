<script setup lang="ts">
const props = defineProps<{
  appId: string;
}>();

const isModalOpen = ref(false);

const emits = defineEmits<{
  success: [CreateServiceResponse | UpdateServiceResponse];
}>();

function handleSuccess(data: CreateServiceResponse | UpdateServiceResponse) {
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
    Add Service
  </UButton>

  <UModal v-model:open="isModalOpen" title="Add Service" description="Create a new service for this application">
    <template #body>
      <CanvasServiceForm :app-id="props.appId" @success="handleSuccess" />
    </template>
  </UModal>
</template>
