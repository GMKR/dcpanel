<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import type { AppResponse } from '~/composables/useApps'

const props = defineProps<{
  data: AppResponse['services'][0]
}>()

const emit = defineEmits<{
  edit: []
  delete: []
}>()

const getStatusColor = (status?: string) => {
  switch (status) {
    case 'running': return 'bg-green-500'
    case 'stopped': return 'bg-gray-500'
    case 'failed': return 'bg-red-500'
    case 'deploying': return 'bg-blue-500'
    default: return 'bg-gray-400'
  }
}
</script>

<template>
  <div class="bg-white rounded-lg border-2 border-gray-200 shadow-sm hover:shadow-md transition-shadow min-w-[280px]">
    <!-- Handles for connections -->
    <Handle :id="`${data.id}-top`" type="target" :position="Position.Top" class="!bg-blue-500 !w-3 !h-3" />
    <Handle :id="`${data.id}-bottom`" type="source" :position="Position.Bottom" class="!bg-blue-500 !w-3 !h-3" />
    <Handle :id="`${data.id}-left`" type="target" :position="Position.Left" class="!bg-blue-500 !w-3 !h-3" />
    <Handle :id="`${data.id}-right`" type="source" :position="Position.Right" class="!bg-blue-500 !w-3 !h-3" />

    <!-- Node Header -->
    <div class="px-4 py-3 border-b border-gray-200 bg-gray-50 rounded-t-lg">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-2 flex-1 min-w-0">
          <div :class="['w-2 h-2 rounded-full flex-shrink-0', getStatusColor()]" />
          <h3 class="font-semibold text-gray-900 truncate">{{ data.name }}</h3>
        </div>
        <div class="flex items-center space-x-1">
          <button
            @click.stop="emit('edit')"
            class="p-1 hover:bg-gray-200 rounded transition-colors"
            title="Edit service"
          >
            <UIcon name="i-heroicons-pencil-square" class="w-4 h-4 text-gray-600" />
          </button>
          <button
            @click.stop="emit('delete')"
            class="p-1 hover:bg-red-100 rounded transition-colors"
            title="Delete service"
          >
            <UIcon name="i-heroicons-trash" class="w-4 h-4 text-red-600" />
          </button>
        </div>
      </div>
    </div>

    <!-- Node Body -->
    <div class="px-4 py-3 space-y-2">
      <!-- Image -->
      <div class="flex items-center space-x-2 text-sm">
        <UIcon name="i-heroicons-cube" class="w-4 h-4 text-gray-400 flex-shrink-0" />
        <span class="text-gray-700 truncate font-mono text-xs">{{ data.image || 'No image' }}</span>
      </div>

      <!-- Ports -->
      <div v-if="data.ports && data.ports.length > 0" class="flex items-start space-x-2 text-sm">
        <UIcon name="i-heroicons-globe-alt" class="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
        <div class="flex flex-wrap gap-1">
          <UBadge
            v-for="port in data.ports.slice(0, 3)"
            :key="port.id"
            color="blue"
            variant="soft"
            size="xs"
          >
            {{ port.hostPort || port.containerPort }}:{{ port.containerPort }}
          </UBadge>
          <UBadge
            v-if="data.ports.length > 3"
            color="gray"
            variant="soft"
            size="xs"
          >
            +{{ data.ports.length - 3 }}
          </UBadge>
        </div>
      </div>

      <!-- Environment Variables -->
      <div v-if="data.envVars && data.envVars.length > 0" class="flex items-center space-x-2 text-sm">
        <UIcon name="i-heroicons-key" class="w-4 h-4 text-gray-400 flex-shrink-0" />
        <span class="text-gray-600 text-xs">{{ data.envVars.length }} env var{{ data.envVars.length > 1 ? 's' : '' }}</span>
      </div>

      <!-- Volumes -->
      <div v-if="data.volumes && data.volumes.length > 0" class="flex items-center space-x-2 text-sm">
        <UIcon name="i-heroicons-circle-stack" class="w-4 h-4 text-gray-400 flex-shrink-0" />
        <span class="text-gray-600 text-xs">{{ data.volumes.length }} volume{{ data.volumes.length > 1 ? 's' : '' }}</span>
      </div>

      <!-- Restart Policy -->
      <div class="flex items-center space-x-2 text-sm">
        <UIcon name="i-heroicons-arrow-path" class="w-4 h-4 text-gray-400 flex-shrink-0" />
        <span class="text-gray-600 text-xs">{{ data.restartPolicy }}</span>
      </div>
    </div>
  </div>
</template>
