<script setup lang='ts'>
defineProps<{
  appId: string;
  serviceId: string;
}>();

const isModalOpen = ref(false);

const emits = defineEmits<{
  success: [CreateServiceRouteResponse];
}>();

function handleSuccess(route: CreateServiceRouteResponse) {
  emits('success', route);
  isModalOpen.value = false;
}

defineOptions({
  inheritAttrs: false,
});
</script>

<template>
  <UButton
    label="Add Route"
    icon="i-lucide-plus"
    v-bind="$attrs"
    @click="isModalOpen = true"
  />
  <UModal
    v-model:open="isModalOpen"
    title="Add Route"
    description="Configure a new route for this service"
  >
    <template #body>
      <ServiceRouteForm :app-id="appId" :service-id="serviceId" @success="handleSuccess" />
    </template>
  </UModal>
</template>
