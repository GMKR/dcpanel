<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";
import { useQuery } from "@tanstack/vue-query";

const props = defineProps<{
  appId: string;
  serviceId: string;
}>();

const toast = useToast();

// Fetch the service to get current networks
const { data: service, isLoading, refetch } = useQuery({
  queryKey: ["service-networks", props.appId, props.serviceId],
  queryFn: async () => {
    const app = await fetchApp(props.appId);
    const foundService = app?.services?.find(s => s.id === props.serviceId);
    if (!foundService) throw new Error("Service not found");
    return foundService;
  },
});

// Fetch service routes to determine if traefik network should be shown
const { data: routes } = useQuery({
  queryKey: ["service-routes", props.appId, props.serviceId],
  queryFn: () => getServiceRoutes(props.appId, props.serviceId),
});

// Compute network items for display
const networkItems = computed(() => {
  const items: Array<{
    id: string;
    networkName: string;
    type: "default" | "traefik" | "custom";
    description: string;
    isAutoManaged: boolean;
  }> = [];

  const serviceNetworks = service.value?.networks || [];
  const hasRoutes = (routes.value?.length || 0) > 0;

  // Add custom networks from service configuration
  serviceNetworks.forEach((network: { id?: string; networkName: string }) => {
    if (network.networkName === "traefik-network") {
      items.push({
        id: network.id || network.networkName,
        networkName: network.networkName,
        type: "traefik",
        description: "Auto-managed for routing",
        isAutoManaged: hasRoutes,
      });
    } else {
      items.push({
        id: network.id || network.networkName,
        networkName: network.networkName,
        type: "custom",
        description: "Custom network",
        isAutoManaged: false,
      });
    }
  });

  // Add traefik network if it has routes but not in the list
  if (hasRoutes && !serviceNetworks.some((n: { networkName: string }) => n.networkName === "traefik-network")) {
    items.push({
      id: "traefik-network",
      networkName: "traefik-network",
      type: "traefik",
      description: "Auto-managed for routing (will be added on deployment)",
      isAutoManaged: true,
    });
  }

  return items;
});

const columns: TableColumn<typeof networkItems.value[number]>[] = [
  { accessorKey: 'networkName', header: 'Network Name' },
  { accessorKey: 'type', header: 'Type' },
  { accessorKey: 'description', header: 'Description' },
  { accessorKey: 'actions', header: '' },
];

// Add network modal
const isAddModalOpen = ref(false);
const newNetworkName = ref("");
const isAddingNetwork = ref(false);

async function handleAddNetwork() {
  if (!newNetworkName.value.trim()) {
    toast.add({
      title: "Error",
      description: "Network name is required",
      color: "error",
    });
    return;
  }

  // Validate network name (Docker network naming rules)
  const validNamePattern = /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/;
  if (!validNamePattern.test(newNetworkName.value)) {
    toast.add({
      title: "Error",
      description: "Network name must start with alphanumeric and contain only alphanumeric, underscore, period, or hyphen",
      color: "error",
    });
    return;
  }

  // Check if network already exists
  if (service.value?.networks?.some((n: { networkName: string }) => n.networkName === newNetworkName.value)) {
    toast.add({
      title: "Error",
      description: "Network already exists",
      color: "error",
    });
    return;
  }

  isAddingNetwork.value = true;

  try {
    const currentNetworks = service.value?.networks || [];
    const updatedNetworks = [...currentNetworks, { networkName: newNetworkName.value }];

    await configureService(props.appId, props.serviceId, {
      name: service.value!.name,
      image: service.value!.image || "",
      networks: updatedNetworks,
    });

    toast.add({
      title: "Network added",
      color: "success",
    });

    newNetworkName.value = "";
    isAddModalOpen.value = false;
    await refetch();
  } catch (error) {
    toast.add({
      title: "Error",
      description: error instanceof Error ? error.message : "Failed to add network",
      color: "error",
    });
  } finally {
    isAddingNetwork.value = false;
  }
}

async function handleDeleteNetwork(networkName: string, isAutoManaged: boolean) {
  if (isAutoManaged) {
    toast.add({
      title: "Cannot delete",
      description: "This network is auto-managed and cannot be removed manually",
      color: "error",
    });
    return;
  }

  if (!confirm(`Are you sure you want to remove the network "${networkName}"?`)) {
    return;
  }

  try {
    const currentNetworks = service.value?.networks || [];
    const updatedNetworks = currentNetworks.filter((n: { networkName: string }) => n.networkName !== networkName);

    await configureService(props.appId, props.serviceId, {
      name: service.value!.name,
      image: service.value!.image || "",
      networks: updatedNetworks,
    });

    toast.add({
      title: "Network removed",
      color: "success",
    });

    await refetch();
  } catch (error) {
    toast.add({
      title: "Error",
      description: error instanceof Error ? error.message : "Failed to remove network",
      color: "error",
    });
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h3 class="text-lg font-semibold">Networks</h3>
      <UButton
        label="Add Network"
        icon="i-lucide-plus"
        @click="isAddModalOpen = true"
      />
    </div>

    <UCard v-if="isLoading">
      <div class="flex items-center justify-center py-8">
        <UIcon name="i-lucide-loader-2" class="w-6 h-6 animate-spin" />
      </div>
    </UCard>

    <UEmpty
      v-else-if="!networkItems || networkItems.length === 0"
      title="No networks configured"
      description="This service will use the default Docker network. Add custom networks to connect with other services."
    >
      <template #icon>
        <UIcon name="i-lucide-network" class="w-12 h-12" />
      </template>
    </UEmpty>

    <UTable v-else :columns="columns" :data="networkItems">
      <template #networkName-cell="{ row }">
        <span class="font-medium">{{ row.original.networkName }}</span>
      </template>

      <template #type-cell="{ row }">
        <UBadge
          v-if="row.original.type === 'traefik'"
          label="Traefik"
          color="primary"
          variant="subtle"
        />
        <UBadge
          v-else-if="row.original.type === 'default'"
          label="Default"
          color="neutral"
          variant="subtle"
        />
        <UBadge
          v-else
          label="Custom"
          color="success"
          variant="subtle"
        />
      </template>

      <template #description-cell="{ row }">
        <span class="text-muted">{{ row.original.description }}</span>
      </template>

      <template #actions-cell="{ row }">
        <UButton
          v-if="!row.original.isAutoManaged && row.original.type === 'custom'"
          icon="i-lucide-trash-2"
          variant="ghost"
          color="error"
          @click="handleDeleteNetwork(row.original.networkName, row.original.isAutoManaged)"
        />
        <span v-else class="text-xs text-muted">Auto-managed</span>
      </template>
    </UTable>

    <!-- Add Network Modal -->
    <UModal v-model:open="isAddModalOpen" title="Add Network">
      <template #body>
        <div class="space-y-4">
          <UFormField
            label="Network Name"
            description="Enter a custom Docker network name (e.g., my-app-network)"
            required
          >
            <UInput
              v-model="newNetworkName"
              placeholder="my-custom-network"
              @keyup.enter="handleAddNetwork"
            />
          </UFormField>

          <div class="bg-muted p-4 rounded-lg">
            <h4 class="text-sm font-semibold mb-2">Network Naming Rules</h4>
            <ul class="text-sm text-muted space-y-1 list-disc list-inside">
              <li>Must start with alphanumeric character</li>
              <li>Can contain letters, numbers, underscore, period, or hyphen</li>
              <li>Example: my-app-network, backend_net, app.network</li>
            </ul>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="flex justify-end gap-3">
          <UButton
            color="neutral"
            variant="subtle"
            @click="isAddModalOpen = false"
          >
            Cancel
          </UButton>
          <UButton
            color="primary"
            :loading="isAddingNetwork"
            @click="handleAddNetwork"
          >
            Add Network
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
