<script setup lang="ts">
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import type { TableColumn } from "@nuxt/ui";

useHead({
  title: "Orphan Containers - DC Panel",
});

const toast = useToast();
const queryClient = useQueryClient();

const { data, suspense, refetch } = useQuery({
  queryKey: ["orphans"],
  queryFn: useOrphansList,
});

onServerPrefetch(async () => await suspense());

const columns: TableColumn<OrphanContainer>[] = [
  { accessorKey: "containerName", header: "Container Name" },
  { accessorKey: "image", header: "Image" },
  { accessorKey: "status", header: "Status" },
  { accessorKey: "appId", header: "App ID" },
  { accessorKey: "serviceName", header: "Service Name" },
  { accessorKey: "actions", header: "" },
];

const selectedContainers = ref<string[]>([]);

const { mutate: cleanupOrphans, isPending } = useMutation({
  mutationFn: (containerIds: string[]) => useOrphansCleanup(containerIds),
  onSuccess: () => {
    toast.add({
      title: "Success",
      description: "Orphan containers removed successfully",
      color: "success",
    });
    selectedContainers.value = [];
    queryClient.invalidateQueries({ queryKey: ["orphans"] });
  },
  onError: (error) => {
    toast.add({
      title: "Error",
      description: error instanceof Error ? error.message : "Failed to remove orphan containers",
      color: "error",
    });
  },
});

const handleCleanupSelected = () => {
  if (selectedContainers.value.length === 0) return;
  cleanupOrphans(selectedContainers.value);
};

const handleCleanupAll = () => {
  if (!data.value?.orphans || data.value.orphans.length === 0) return;
  const allContainerIds = data.value.orphans.map(o => o.containerId);
  cleanupOrphans(allContainerIds);
};

const toggleContainer = (containerId: string) => {
  const index = selectedContainers.value.indexOf(containerId);
  if (index === -1) {
    selectedContainers.value.push(containerId);
  } else {
    selectedContainers.value.splice(index, 1);
  }
};

const isSelected = (containerId: string) => {
  return selectedContainers.value.includes(containerId);
};
</script>

<template>
  <div class="min-h-screen bg-muted">
    <UContainer class="py-8">
      <!-- Header -->
      <div class="mb-8">
        <div class="flex items-center gap-4 mb-4">
          <UButton
            icon="i-lucide-arrow-left"
            variant="ghost"
            to="/"
          />
          <div class="flex-1">
            <h1 class="text-3xl font-bold text-highlighted">Orphan Containers</h1>
            <p class="mt-2 text-sm text-muted">
              Containers running in Docker but not tracked in the database
            </p>
          </div>
        </div>

        <!-- Actions -->
        <div v-if="data?.orphans && data.orphans.length > 0" class="flex gap-3">
          <UButton
            icon="i-lucide-trash-2"
            color="error"
            :disabled="selectedContainers.length === 0"
            :loading="isPending"
            @click="handleCleanupSelected"
          >
            Remove Selected ({{ selectedContainers.length }})
          </UButton>
          <UButton
            icon="i-lucide-trash-2"
            color="error"
            variant="outline"
            :loading="isPending"
            @click="handleCleanupAll"
          >
            Remove All ({{ data.orphans.length }})
          </UButton>
          <UButton
            icon="i-lucide-refresh-cw"
            variant="ghost"
            @click="refetch()"
          >
            Refresh
          </UButton>
        </div>
      </div>

      <!-- Empty State -->
      <UEmpty
        v-if="!data?.orphans || data.orphans.length === 0"
        icon="i-lucide-check-circle"
        title="No orphan containers"
        description="All containers are properly tracked in the database."
        variant="subtle"
      >
        <template #actions>
          <UButton
            icon="i-lucide-refresh-cw"
            @click="refetch()"
          >
            Refresh
          </UButton>
        </template>
      </UEmpty>

      <!-- Orphans Table -->
      <UCard v-else>
        <UTable :columns="columns" :data="data.orphans">
          <template #containerName-cell="{ row }">
            <div class="flex items-center gap-2">
              <UCheckbox
                :model-value="isSelected(row.original.containerId)"
                @update:model-value="toggleContainer(row.original.containerId)"
              />
              <span class="font-mono text-sm">{{ row.original.containerName }}</span>
            </div>
          </template>

          <template #image-cell="{ row }">
            <span class="text-sm text-muted">{{ row.original.image }}</span>
          </template>

          <template #status-cell="{ row }">
            <UBadge
              :color="row.original.status.includes('Up') ? 'success' : 'neutral'"
              variant="subtle"
            >
              {{ row.original.status }}
            </UBadge>
          </template>

          <template #appId-cell="{ row }">
            <span class="font-mono text-xs text-muted">{{ row.original.appId }}</span>
          </template>

          <template #serviceName-cell="{ row }">
            <span class="text-sm">{{ row.original.serviceName }}</span>
          </template>

          <template #actions-cell="{ row }">
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              size="xs"
              :loading="isPending"
              @click="cleanupOrphans([row.original.containerId])"
            />
          </template>
        </UTable>
      </UCard>

      <!-- Info Card -->
      <UCard v-if="data?.orphans && data.orphans.length > 0" class="mt-6">
        <div class="flex items-start gap-3">
          <UIcon name="i-lucide-info" class="h-5 w-5 text-info shrink-0 mt-0.5" />
          <div class="text-sm text-muted">
            <p class="font-medium text-highlighted mb-1">What are orphan containers?</p>
            <p>
              Orphan containers are Docker containers that are still running or stopped
              in your Docker environment but no longer exist in the database. This can happen when:
            </p>
            <ul class="list-disc list-inside mt-2 space-y-1">
              <li>A service was deleted from the database but not cleaned up</li>
              <li>An app was removed without properly stopping containers</li>
              <li>A deployment failed and left containers behind</li>
            </ul>
            <p class="mt-2">
              It's safe to remove orphan containers as they are no longer managed by DC Panel.
            </p>
          </div>
        </div>
      </UCard>
    </UContainer>
  </div>
</template>
