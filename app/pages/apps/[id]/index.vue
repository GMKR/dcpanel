<script setup lang="ts">
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'
import { fetchApp, deployApp, restartApp, stopApp } from '~/composables/useApps'
import { deleteService } from '~/composables/useServices'
import { useCanvas } from '~/composables/useCanvas'
import ServiceNode from '~/components/canvas/ServiceNode.vue'

const appId = useRouteParams<string>("id");

// Fetch app data
const { data: app, suspense, isLoading, error } = useQuery({
  queryKey: ["apps", appId],
  queryFn: () => fetchApp(appId.value),
  refetchInterval: 5000, // Poll every 5 seconds
});

onServerPrefetch(async () => await suspense());

// Canvas setup
const canvas = useCanvas()
const { onNodeDragStop, fitView } = useVueFlow()

// Watch for app data changes and update canvas
watch(() => app.value?.services, (services) => {
  if (services) {
    canvas.setNodesFromServices(services)
    nextTick(() => fitView({ padding: 0.2 }))
  }
}, { immediate: true })

// Handle node position changes
onNodeDragStop((event) => {
  const nodeId = event.node.id
  const position = event.node.position
  canvas.updateNodePosition(nodeId, position)
})

// Service management
const queryClient = useQueryClient()
const showDeleteConfirm = ref(false)
const serviceToDelete = ref<string | null>(null)
const showEditModal = ref(false)
const serviceToEdit = ref<string | null>(null)

const handleEditService = (serviceId: string) => {
  serviceToEdit.value = serviceId
  showEditModal.value = true
}

const handleDeleteService = (serviceId: string) => {
  serviceToDelete.value = serviceId
  showDeleteConfirm.value = true
}

const { mutate: removeService, isPending: isDeleting } = useMutation({
  mutationFn: (serviceId: string) => deleteService(appId.value, serviceId),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
    showDeleteConfirm.value = false;
    serviceToDelete.value = null;
  },
});

const confirmDelete = () => {
  if (serviceToDelete.value) {
    removeService(serviceToDelete.value);
  }
};

const handleServiceSuccess = () => {
  queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
  showEditModal.value = false;
};

// App controls
const { mutate: deploy, isPending: isDeploying } = useMutation({
  mutationFn: () => deployApp(appId.value),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
  },
});

const { mutate: restart, isPending: isRestarting } = useMutation({
  mutationFn: () => restartApp(appId.value),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
  },
});

const { mutate: stop, isPending: isStopping } = useMutation({
  mutationFn: () => stopApp(appId.value),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
  },
});

// Custom node types
const nodeTypes = {
  service: ServiceNode
}
</script>

<template>
  <div class="h-screen flex flex-col bg-gray-50">
    <!-- Header -->
    <div class="bg-white border-b border-gray-200 px-6 py-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-4">
          <NuxtLink to="/" class="text-gray-400 hover:text-gray-600">
            <UIcon name="i-heroicons-arrow-left" class="w-5 h-5" />
          </NuxtLink>
          <div v-if="app">
            <h1 class="text-2xl font-bold text-gray-900">{{ app.name }}</h1>
            <p v-if="app.description" class="text-sm text-gray-600">{{ app.description }}</p>
          </div>
          <div v-else-if="isLoading">
            <div class="h-8 w-48 bg-gray-200 animate-pulse rounded" />
          </div>
        </div>

        <!-- App Controls -->
        <div v-if="app" class="flex items-center space-x-2">
          <UBadge
            :color="app.status === 'running' ? 'success' : app.status === 'failed' ? 'error' : app.status === 'deploying' ? 'primary' : 'neutral'"
            size="lg"
          >
            {{ app.status }}
          </UBadge>

          <UButton
            color="primary"
            variant="subtle"
            icon="i-heroicons-rocket-launch"
            :loading="isDeploying"
            @click="deploy()"
          >
            Deploy
          </UButton>

          <UButton
            color="info"
            variant="subtle"
            icon="i-heroicons-arrow-path"
            :loading="isRestarting"
            :disabled="app.status !== 'running'"
            @click="restart()"
          >
            Restart
          </UButton>

          <UButton
            color="error"
            variant="subtle"
            icon="i-heroicons-stop"
            :loading="isStopping"
            :disabled="app.status !== 'running'"
            @click="stop()"
          >
            Stop
          </UButton>

          <CanvasServiceCreateButton :app-id="appId" @success="handleServiceSuccess" />
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex-1 flex items-center justify-center">
      <UIcon name="i-heroicons-arrow-path" class="animate-spin text-4xl text-gray-400" />
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="flex-1 flex items-center justify-center">
      <div class="text-center">
        <UIcon name="i-heroicons-x-circle" class="mx-auto h-12 w-12 text-red-400" />
        <h3 class="mt-2 text-sm font-medium text-red-800">Error loading application</h3>
        <p class="mt-1 text-sm text-red-700">{{ error }}</p>
      </div>
    </div>

    <!-- Canvas -->
    <div v-else-if="app" class="flex-1 relative">
      <VueFlow
        :nodes="canvas.nodes.value"
        :edges="canvas.edges.value"
        :node-types="nodeTypes"
        fit-view-on-init
        class="bg-gray-50"
      >
        <Background pattern-color="#e5e7eb" :gap="16" />
        <Controls />
        <MiniMap />

        <template #node-service="{ data }">
          <ServiceNode
            :data="data"
            @edit="handleEditService(data.id)"
            @delete="handleDeleteService(data.id)"
          />
        </template>
      </VueFlow>

      <!-- Empty state overlay -->
      <div
        v-if="!app.services || app.services.length === 0"
        class="absolute inset-0 flex items-center justify-center pointer-events-none"
      >
        <div class="text-center bg-white rounded-lg shadow-lg p-8 pointer-events-auto">
          <UIcon name="i-heroicons-cube-transparent" class="mx-auto h-12 w-12 text-gray-400" />
          <h3 class="mt-2 text-sm font-semibold text-gray-900">No services</h3>
          <p class="mt-1 text-sm text-gray-500">Get started by adding a service to your application.</p>
          <div class="mt-6">
            <CanvasServiceCreateButton :app-id="appId" @success="handleServiceSuccess" />
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Service Modal -->
    <UModal v-model:open="showEditModal" title="Edit Service" description="Update service configuration">
      <template #body>
        <CanvasServiceForm
          v-if="app && serviceToEdit"
          :app-id="appId"
          :service="app.services?.find(s => s.id === serviceToEdit)"
          @success="handleServiceSuccess"
        />
      </template>
    </UModal>

    <!-- Delete Confirmation Modal -->
    <UModal v-model:open="showDeleteConfirm" title="Delete Service" description="Are you sure you want to delete this service? This action cannot be undone.">
      <template #footer>
        <div class="flex justify-end gap-3">
          <UButton
            color="neutral"
            variant="subtle"
            @click="showDeleteConfirm = false"
          >
            Cancel
          </UButton>
          <UButton
            color="error"
            :loading="isDeleting"
            @click="confirmDelete"
          >
            Delete
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
@import '@vue-flow/controls/dist/style.css';
@import '@vue-flow/minimap/dist/style.css';
</style>
