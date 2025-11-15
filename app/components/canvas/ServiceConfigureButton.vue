<script setup lang="ts">
const props = defineProps<{
  appId: string;
  service: AppResponse["services"][number];
}>();

const isModalOpen = ref(false);

const emits = defineEmits<{
  success: [ConfigureServiceResponse];
}>();

function handleSuccess(data: ConfigureServiceResponse) {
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
    icon="i-heroicons-cog-6-tooth"
    size="xs"
    color="neutral"
    variant="subtle"
    @click="isModalOpen = true"
  >
    Configure
  </UButton>

  <UModal v-model:open="isModalOpen" title="Configure Service" :description="`Configure settings for ${service.name}`">
    <template #body>
      <CanvasServiceConfigureForm :app-id="props.appId" :service="service" @success="handleSuccess" />
    </template>
  </UModal>
</template>