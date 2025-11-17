<script setup lang="ts">
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'
import type { NodeDragEvent } from '@vue-flow/core';

const appId = useRouteParams<string>("id");

// Fetch app data
const { data: app, suspense, isLoading, error } = useQuery({
  queryKey: ["apps", appId],
  queryFn: () => fetchApp(appId.value),
  refetchInterval: 5000, // Poll every 5 seconds
});

// Fetch deployment status
const { data: deploymentStatus } = useQuery({
  queryKey: ["apps", appId, "deployment-status"],
  queryFn: () => fetchAppDeploymentStatus(appId.value),
  refetchInterval: 5000, // Poll every 5 seconds
  enabled: computed(() => !!app.value), // Only fetch when app is loaded
});

const title = computed(() => app.value?.name ? `${app.value.name} - Application` : 'Application');

useHead({
  title,
})


onServerPrefetch(async () => await suspense());

// Canvas setup
const canvas = useCanvas()
const vueFlowRef = useTemplateRef('vueFlow')

// Watch for app data changes and update canvas
watch(() => app.value?.services, (services) => {
  if (services) {
    canvas.setNodesFromServices(services)
    // Use the safe fitView from wrapper
    nextTick(() => {
      vueFlowRef.value?.fitView({ padding: 0.4, maxZoom: 0.8 })
    })
  }
}, { immediate: true })

// Handle node position changes
const handleNodeDragStop = (event: NodeDragEvent) => {
  const nodeId = event.node.id
  const position = event.node.position
  canvas.updateNodePosition(nodeId, position)
}

// Service management
const queryClient = useQueryClient()
const showDeleteConfirm = ref(false)
const serviceToDelete = ref<string | null>(null)
const showConfigureModal = ref(false)
const serviceToConfigure = ref<string | null>(null)

const handleDeleteService = (serviceId: string) => {
  serviceToDelete.value = serviceId
  showDeleteConfirm.value = true
}

const handleConfigureService = (serviceId: string) => {
  serviceToConfigure.value = serviceId
  showConfigureModal.value = true
}

const { mutate: removeService, isPending: isDeleting } = useMutation({
  mutationFn: (serviceId: string) => deleteService(appId.value, serviceId),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value, "deployment-status"] });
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
  queryClient.invalidateQueries({ queryKey: ["apps", appId.value, "deployment-status"] });
  showConfigureModal.value = false;
};

// App controls
const { mutate: deploy, isPending: isDeploying } = useMutation({
  mutationFn: () => deployApp(appId.value),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value, "deployment-status"] });
  },
});

const { mutate: restart, isPending: isRestarting } = useMutation({
  mutationFn: () => restartApp(appId.value),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value, "deployment-status"] });
  },
});

const { mutate: stop, isPending: isStopping } = useMutation({
  mutationFn: () => stopApp(appId.value),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value] });
    queryClient.invalidateQueries({ queryKey: ["apps", appId.value, "deployment-status"] });
  },
});

// Custom node types
const nodeTypes = {
  service: defineAsyncComponent(() => import('~/components/canvas/ServiceNode.vue'))
}
</script>

<template>
  <div class="h-screen flex flex-col bg-muted">
    <!-- Header -->
    <div class="bg-elevated border-b border-default px-6 py-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-4">
          <NuxtLink to="/" class="text-dimmed hover:text-toned">
            <UIcon name="i-lucide-arrow-left" class="w-5 h-5" />
          </NuxtLink>
          <div v-if="app">
            <h1 class="text-2xl font-bold text-highlighted">{{ app.name }}</h1>
            <p v-if="app.description" class="text-sm text-muted">{{ app.description }}</p>
          </div>
          <div v-else-if="isLoading">
            <div class="h-8 w-48 bg-accented animate-pulse rounded" />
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

          <UBadge
            v-if="deploymentStatus?.hasChanges"
            color="warning"
            size="lg"
          >
            {{ deploymentStatus.deployedHash ? 'Changes Pending' : 'Not Deployed' }}
          </UBadge>

          <UButton
            color="primary"
            variant="subtle"
            icon="i-lucide-rocket"
            :loading="isDeploying"
            @click="deploy()"
          >
            Deploy
          </UButton>

          <UButton
            color="info"
            variant="subtle"
            icon="i-lucide-rotate-ccw"
            :loading="isRestarting"
            :disabled="app.status !== 'running'"
            @click="restart()"
          >
            Restart
          </UButton>

          <UButton
            color="error"
            variant="subtle"
            icon="i-lucide-circle-stop"
            :loading="isStopping"
            :disabled="app.status !== 'running'"
            @click="stop()"
          >
            Stop
          </UButton>

          <UButton
            color="neutral"
            variant="subtle"
            icon="i-lucide-scroll-text"
            :to="`/apps/${appId}/logs`"
          >
            Logs
          </UButton>

          <CanvasServiceCreateButton :app-id="appId" @success="handleServiceSuccess" />
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex-1 flex items-center justify-center">
      <UIcon name="i-lucide-loader-circle" class="animate-spin text-4xl text-dimmed" />
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="flex-1 flex items-center justify-center">
      <div class="text-center">
        <UIcon name="i-lucide-circle-x" class="mx-auto h-12 w-12 text-error" />
        <h3 class="mt-2 text-sm font-medium text-error">Error loading application</h3>
        <p class="mt-1 text-sm text-error">{{ error }}</p>
      </div>
    </div>

    <!-- Canvas -->
    <div v-else-if="app" class="flex-1 relative">
      <CanvasVueFlowWrapper
        ref="vueFlow"
        :nodes="canvas.nodes.value"
        :edges="canvas.edges.value"
        :node-types="nodeTypes"
        class="bg-muted"
        :min-zoom="1"
        @node-drag-stop="handleNodeDragStop"
      >
        <template #node-service="{ data }">
          <CanvasServiceNode
            :app-id="app.id"
            :data="data"
            @delete="handleDeleteService(data.id)"
            @configure="handleConfigureService(data.id)"
          />
        </template>
      </CanvasVueFlowWrapper>

      <!-- Empty state overlay -->
      <div
        v-if="!app.services || app.services.length === 0"
        class="absolute inset-0 flex items-center justify-center pointer-events-none"
      >
        <div class="pointer-events-auto">
          <UEmpty
            icon="i-lucide-cuboid"
            title="No services"
            description="Get started by adding a service to your application."
            variant="outline"
          >
            <template #actions>
              <CanvasServiceCreateButton :app-id="appId" @success="handleServiceSuccess" />
            </template>
          </UEmpty>
        </div>
      </div>
    </div>

    <!-- Configure service slideover -->
    <USlideover v-model:open="showConfigureModal" title="Configure Service" description="Configure service settings" :ui="{ content: 'right-0 inset-y-0 w-full max-w-4xl' }">
      <template #body>
        <CanvasServiceConfigureForm
          v-if="app && serviceToConfigure"
          :app-id="appId"
          :service="app.services?.find(s => s.id === serviceToConfigure)"
          @success="handleServiceSuccess"
          @close="showConfigureModal = false"
        />
      </template>
    </USlideover>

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
