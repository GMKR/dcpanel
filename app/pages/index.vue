<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { fetchApps } from "~/composables/useApps";

useHead({
  title: 'DC Panel',
});

const { data: apps, suspense } = useQuery({
  queryKey: ["apps"],
  queryFn: fetchApps,
});

onServerPrefetch(async () => await suspense());

const handleCreateSuccess = (data: AppCreateResponse) => {
  navigateTo({ name: "apps-id", params: { id: data.id } });
};
</script>

<template>
  <div class="min-h-screen bg-muted">
    <UContainer class="py-8">
      <!-- Header -->
      <div class="mb-8 flex justify-between items-center">
        <div>
          <h1 class="text-3xl font-bold text-highlighted">Applications</h1>
          <p class="mt-2 text-sm text-muted">Manage and monitor your applications</p>
        </div>
        <div class="flex gap-3">
          <UButton
            icon="i-lucide-database"
            variant="outline"
            to="/registries"
          >
            Docker Registries
          </UButton>
          <UButton
            icon="i-lucide-container"
            variant="outline"
            to="/orphans"
          >
            Orphan Containers
          </UButton>
          <AppCreateButton
            color="primary"
            size="lg"
            @success="handleCreateSuccess"
          />
        </div>
      </div>

      <!-- Empty State -->
      <UEmpty
        v-if="!apps?.results || apps.results.length === 0"
        icon="i-lucide-cuboid"
        title="No applications"
        description="Get started by creating a new application."
        variant="subtle"
      >
        <template #actions>
          <AppCreateButton
            color="primary"
            @success="handleCreateSuccess"
          />
        </template>
      </UEmpty>

      <!-- Apps Grid -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <NuxtLink
          v-for="app in apps.results"
          :key="app.id"
          :to="{ name: 'apps-id', params: { id: app.id } }"
          class="block transition-all duration-200 hover:scale-[1.02]"
        >
          <UCard>
            <div class="flex items-start justify-between">
              <div class="flex-1 min-w-0">
                <h3 class="text-lg font-semibold text-highlighted truncate">
                  {{ app.name }}
                </h3>
                <p v-if="app.description" class="mt-1 text-sm text-muted line-clamp-2">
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

            <div class="mt-4 flex items-center text-sm text-muted">
              <UIcon name="i-lucide-clock" class="mr-1.5 h-4 w-4" />
              <span v-if="app.lastDeployedAt">
                Last deployed {{ new Date(app.lastDeployedAt).toLocaleDateString() }}
              </span>
              <span v-else>Never deployed</span>
            </div>

            <div v-if="app.lastError" class="mt-3 text-sm text-error truncate">
              <UIcon name="i-lucide-triangle-alert" class="inline mr-1 h-4 w-4" />
              {{ app.lastError }}
            </div>
          </UCard>
        </NuxtLink>
      </div>
    </UContainer>
  </div>
</template>
