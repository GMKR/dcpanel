<script setup lang="ts">
const props = defineProps<{
  appId: string;
  service: AppResponse["services"][number];
}>();

const isSlideoverOpen = ref(false);

const emits = defineEmits<{
  success: [ConfigureServiceResponse];
}>();

function handleSuccess(data: ConfigureServiceResponse) {
  emits("success", data);
  isSlideoverOpen.value = false;
}

function handleClose() {
  isSlideoverOpen.value = false;
}

defineOptions({
  inheritAttrs: false,
});
</script>

<template>
  <USlideover v-model:open="isSlideoverOpen" title="Configure Service" :description="`Configure settings for ${service.name}`" :ui="{ content: 'right-0 inset-y-0 w-full max-w-4xl' }">
    <UButton
      v-bind="$attrs"
      icon="i-lucide-settings"
      size="xs"
      color="neutral"
      variant="subtle"
    >
      Configure
    </UButton>

    <template #body>
      <CanvasServiceConfigureForm 
        :app-id="props.appId" 
        :service="service" 
        @success="handleSuccess"
        @close="handleClose"
      />
    </template>
  </USlideover>
</template>