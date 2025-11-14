<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { fetchApps } from "~/composables/useApps";

const { data: apps, suspense } = useQuery({
  queryKey: ["apps"],
  queryFn: fetchApps,
});

onServerPrefetch(async () => await suspense());

const handleCreateSuccess = (data: { id: string }) => {
  navigateTo({ name: "apps-id", params: { id: data.id } });
};
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Header -->
      <div class="mb-8">
        <div class="flex justify-between items-center">
          <div>
            <h1 class="text-3xl font-bold text-gray-900">Applications</h1>
            <p class="mt-2 text-sm text-gray-600">Manage and monitor your applications</p>
          </div>
          <AppCreateButton
            color="primary"
            size="lg"
            @success="handleCreateSuccess"
          />
        </div>
      </div>

      <!-- Empty State -->
      <div
        v-if="!apps?.results || apps.results.length === 0"
        class="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300"
      >
        <UIcon name="i-heroicons-cube" class="mx-auto h-12 w-12 text-gray-400" />
        <h3 class="mt-2 text-sm font-semibold text-gray-900">No applications</h3>
        <p class="mt-1 text-sm text-gray-500">Get started by creating a new application.</p>
        <div class="mt-6">
          <AppCreateButton
            color="primary"
            @success="handleCreateSuccess"
          />
        </div>
      </div>

      <!-- Apps Grid -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <NuxtLink
          v-for="app in apps.results"
          :key="app.id"
          :to="{ name: 'apps-id', params: { id: app.id } }"
          class="block bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-200"
        >
          <div class="p-6">
            <div class="flex items-start justify-between">
              <div class="flex-1 min-w-0">
                <h3 class="text-lg font-semibold text-gray-900 truncate">
                  {{ app.name }}
                </h3>
                <p v-if="app.description" class="mt-1 text-sm text-gray-500 line-clamp-2">
                  {{ app.description }}
                </p>
              </div>
              <UBadge
                :color="app.status === 'running' ? 'success' : app.status === 'failed' ? 'error' : app.status === 'deploying' ? 'info' : 'neutral'"
                variant="subtle"
                class="ml-2 shrink-0"
              >
                {{ app.status }}
              </UBadge>
            </div>

            <div class="mt-4 flex items-center text-sm text-gray-500">
              <UIcon name="i-heroicons-clock" class="mr-1.5 h-4 w-4" />
              <span v-if="app.lastDeployedAt">
                Last deployed {{ new Date(app.lastDeployedAt).toLocaleDateString() }}
              </span>
              <span v-else>Never deployed</span>
            </div>

            <div v-if="app.lastError" class="mt-3 text-sm text-red-600 truncate">
              <UIcon name="i-heroicons-exclamation-triangle" class="inline mr-1 h-4 w-4" />
              {{ app.lastError }}
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
