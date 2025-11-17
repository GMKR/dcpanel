<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import type { TableColumn } from "@nuxt/ui";

useHead({
  title: "Docker Registries - DC Panel",
});

const page = useRouteQuery("page", 1, { transform: Number });
const search = useRouteQuery<string | undefined>("search", undefined);

const { data, suspense } = useQuery({
  queryKey: ["registries", page, search],
  queryFn: () => fetchRegistries({ page: page.value, search: search.value, limit: 20 }),
});

onServerPrefetch(async () => await suspense());

const columns: TableColumn<RegistryListItem>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "registryType", header: "Type" },
  { accessorKey: "registryUrl", header: "URL" },
  { accessorKey: "username", header: "Username" },
  { accessorKey: "isDefault", header: "Default" },
  { accessorKey: "actions", header: "" },
];

const registryTypeLabels: Record<string, string> = {
  docker_hub: "Docker Hub",
  github: "GitHub",
  aws_ecr: "AWS ECR",
  google_gcr: "Google GCR",
  azure_acr: "Azure ACR",
  custom: "Custom",
};
</script>

<template>
  <div class="min-h-screen bg-muted">
    <UContainer class="py-8">
      <!-- Header -->
      <div class="mb-8 flex justify-between items-center">
        <div>
          <h1 class="text-3xl font-bold text-highlighted">Docker Registries</h1>
          <p class="mt-2 text-sm text-muted">Manage Docker registry configurations for pulling images</p>
        </div>
        <div class="flex gap-3">
          <UButton
            icon="i-lucide-arrow-left"
            variant="outline"
            to="/"
          >
            Back to Apps
          </UButton>
          <RegistryCreateButton color="primary" size="lg" />
        </div>
      </div>

      <!-- Empty State -->
      <UEmpty
        v-if="!data?.results || data.results.length === 0"
        icon="i-lucide-database"
        title="No registries configured"
        description="Add a Docker registry to pull images from private registries."
        variant="subtle"
      >
        <template #actions>
          <RegistryCreateButton color="primary" />
        </template>
      </UEmpty>

      <!-- Registries Table -->
      <UCard v-else>
        <template #header>
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-semibold text-highlighted">Registries</h2>
            <UInput
              v-model="search"
              icon="i-lucide-search"
              placeholder="Search registries..."
              class="w-64"
            />
          </div>
        </template>

        <UTable :columns="columns" :data="data.results">
          <template #name-cell="{ row }">
            <div class="font-medium text-highlighted">
              {{ row.original.name }}
            </div>
          </template>

          <template #registryType-cell="{ row }">
            <UBadge variant="subtle">
              {{ registryTypeLabels[row.original.registryType] }}
            </UBadge>
          </template>

          <template #registryUrl-cell="{ row }">
            <div class="text-sm text-muted font-mono">
              {{ row.original.registryUrl }}
            </div>
          </template>

          <template #username-cell="{ row }">
            <div class="text-sm text-default">
              {{ row.original.username || "-" }}
            </div>
          </template>

          <template #isDefault-cell="{ row }">
            <UBadge v-if="row.original.isDefault" color="success" variant="subtle">
              Default
            </UBadge>
            <span v-else class="text-sm text-muted">-</span>
          </template>

          <template #actions-cell="{ row }">
            <div class="flex justify-end">
              <RegistryActionsMenu :registry="row.original" />
            </div>
          </template>
        </UTable>

        <template #footer>
          <div class="flex justify-center">
            <UPagination
              v-model:page="page"
              :total="data.pagination.total"
              :page-size="data.pagination.limit"
            />
          </div>
        </template>
      </UCard>
    </UContainer>
  </div>
</template>
