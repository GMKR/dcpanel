<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";

defineOptions({
  inheritAttrs: false,
});

const { data: registries, isLoading } = useQuery({
  queryKey: ["registries-all"],
  queryFn: () => fetchRegistries({ page: 1, limit: 100 }),
});

const options = computed(() => {
  if (!registries.value?.results) return [];

  return registries.value.results.map((registry) => ({
    label: registry.name,
    value: registry.id,
    description: registry.registryUrl,
  }));
});
</script>

<template>
  <USelectMenu :items="options" :loading="isLoading" v-bind="$attrs" class="w-full">
    <template #item="{ item }">
      <div class="flex flex-col">
        <span class="font-medium">{{ item.label }}</span>
        <span class="text-xs text-muted font-mono">{{ item.description }}</span>
      </div>
    </template>
  </USelectMenu>
</template>
