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
import ServiceForm from '~/components/canvas/ServiceForm.vue'

const appId = useRouteParams<string>("id");

// Fetch app data
const { data: app, suspense } = useQuery({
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
const selectedService = ref<string | null>(null)
const showServiceModal = ref(false)
const showDeleteConfirm = ref(false)
const serviceToDelete = ref<string | null>(null)

const handleEditService = (serviceId: string) => {
  selectedService.value = serviceId
  showServiceModal.value = true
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
            :color="app.status === 'running' ? 'green' : app.status === 'failed' ? 'red' : app.status === 'deploying' ? 'blue' : 'gray'"
            size="lg"
          >
            {{ app.status }}
          </UBadge>

          <UButton
            color="primary"
            variant="soft"
            icon="i-heroicons-rocket-launch"
            :loading="isDeploying"
            @click="deploy()"
          >
            Deploy
          </UButton>

          <UButton
            color="info"
            variant="soft"
            icon="i-heroicons-arrow-path"
            :loading="isRestarting"
            :disabled="app.status !== 'running'"
            @click="restart()"
          >
            Restart
          </UButton>

          <UButton
            color="error"
            variant="soft"
            icon="i-heroicons-stop"
            :loading="isStopping"
            :disabled="app.status !== 'running'"
            @click="stop()"
          >
            Stop
          </UButton>

          <UButton
            color="gray"
            variant="soft"
            icon="i-heroicons-plus"
            @click="() => { selectedService = null; showServiceModal = true; }"
          >
            Add Service
          </UButton>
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

        <template #node-service="{ data, id }">
          <ServiceNode
            :data="data"
            @edit="handleEditService(id)"
            @delete="handleDeleteService(id)"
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
            <UButton
              color="primary"
              icon="i-heroicons-plus"
              @click="() => { selectedService = null; showServiceModal = true; }"
            >
              Add Service
            </UButton>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <UModal v-model="showDeleteConfirm">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Delete Service</h3>
        <p class="text-sm text-gray-600 mb-6">
          Are you sure you want to delete this service? This action cannot be undone.
        </p>
        <div class="flex justify-end space-x-3">
          <UButton
            color="gray"
            variant="soft"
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
      </div>
    </UModal>

    <!-- Service Modal -->
    <UModal v-model="showServiceModal" :ui="{ width: 'max-w-4xl' }">
      <ServiceForm
        v-if="app"
        :app-id="appId"
        :service="selectedService ? app.services?.find(s => s.id === selectedService) : undefined"
        @close="showServiceModal = false"
        @success="() => {}"
      />
    </UModal>
  </div>
</template>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
@import '@vue-flow/controls/dist/style.css';
@import '@vue-flow/minimap/dist/style.css';
</style>
