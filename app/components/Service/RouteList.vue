<script setup lang='ts'>
import type { TableColumn } from "@nuxt/ui";
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";

const props = defineProps<{
  appId: string;
  serviceId: string;
}>();

const toast = useToast();
const queryClient = useQueryClient();

const { data: routes, isLoading } = useQuery({
  queryKey: ["service-routes", props.appId, props.serviceId],
  queryFn: () => getServiceRoutes(props.appId, props.serviceId),
});

const { mutate: deleteRoute } = useMutation({
  mutationFn: (routeId: string) => {
    return deleteServiceRoute(props.appId, props.serviceId, routeId);
  },
  onSuccess: () => {
    toast.add({
      title: "Route deleted",
      color: "success",
    });
    queryClient.invalidateQueries({ queryKey: ["service-routes", props.appId, props.serviceId] });
  },
  onError: (error: Error) => {
    toast.add({
      title: "Error",
      description: error.message || "Failed to delete route",
      color: "error",
    });
  },
});

const columns: TableColumn<ServiceRouteItem>[] = [
  { accessorKey: 'type', header: 'Type' },
  { accessorKey: 'domain', header: 'Domain' },
  { accessorKey: 'path', header: 'Path' },
  { accessorKey: 'targetPort', header: 'Port' },
  { accessorKey: 'tlsEnabled', header: 'SSL' },
  { accessorKey: 'priority', header: 'Priority' },
  { accessorKey: 'actions', header: '' },
];

function handleDelete(routeId: string) {
  if (confirm('Are you sure you want to delete this route?')) {
    deleteRoute(routeId);
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h3 class="text-lg font-semibold">Routes</h3>
      <ServiceRouteCreateButton :app-id="appId" :service-id="serviceId" />
    </div>

    <UCard v-if="isLoading">
      <div class="flex items-center justify-center py-8">
        <UIcon name="i-lucide-loader-2" class="w-6 h-6 animate-spin" />
      </div>
    </UCard>

    <UEmpty
      v-else-if="!routes || routes.length === 0"
      title="No routes configured"
      description="Add a route to make this service accessible via a domain or path"
    >
      <template #icon>
        <UIcon name="i-lucide-route" class="w-12 h-12" />
      </template>
    </UEmpty>

    <UTable v-else :columns="columns" :data="routes">
      <template #type-cell="{ row }">
        <UBadge :label="row.original.type" variant="subtle" />
      </template>

      <template #domain-cell="{ row }">
        <span v-if="row.original.domain">{{ row.original.domain }}</span>
        <span v-else class="text-muted">—</span>
      </template>

      <template #path-cell="{ row }">
        <span v-if="row.original.path">{{ row.original.path }}</span>
        <span v-else class="text-muted">—</span>
      </template>

      <template #tlsEnabled-cell="{ row }">
        <UBadge
          v-if="row.original.tlsEnabled"
          label="HTTPS"
          color="success"
          variant="subtle"
        />
        <UBadge
          v-else
          label="HTTP"
          color="neutral"
          variant="subtle"
        />
      </template>

      <template #priority-cell="{ row }">
        <span>{{ row.original.priority || 0 }}</span>
      </template>

      <template #actions-cell="{ row }">
        <UButton
          icon="i-lucide-trash-2"
          variant="ghost"
          color="error"
          @click="handleDelete(row.original.id)"
        />
      </template>
    </UTable>
  </div>
</template>
