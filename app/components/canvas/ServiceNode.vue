<script setup lang="ts">
import type { AppResponse } from '~/composables/useApps'

const props = defineProps<{
  appId: string;
  data: AppResponse["services"][0];
}>();

const emits = defineEmits<{
  delete: [];
  configure: [];
}>();

const getStatusColor = (status?: string) => {
  switch (status) {
    case 'running': return 'bg-success'
    case 'stopped': return 'bg-neutral'
    case 'failed': return 'bg-error'
    case 'deploying': return 'bg-primary'
    default: return 'bg-neutral'
  }
}
</script>

<template>
  <div class="min-w-[280px]">
    <UCard>
      <!-- Node Header -->
      <template #header>
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2 flex-1 min-w-0">
            <div :class="['w-2 h-2 rounded-full flex-shrink-0', getStatusColor()]" />
            <h3 class="font-semibold text-highlighted truncate">{{ data.name }}</h3>
          </div>
          <div class="flex items-center space-x-1">
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-heroicons-cog-6-tooth"
              title="Configure service"
              @click.stop="emits('configure')"
            />
            <UButton
              color="error"
              variant="ghost"
              size="xs"
              icon="i-heroicons-trash"
              title="Delete service"
              @click.stop="emits('delete')"
            />
          </div>
        </div>
      </template>

      <!-- Node Body -->
      <div class="space-y-2">
      <!-- Image -->
      <div class="flex items-center space-x-2 text-sm">
        <UIcon name="i-heroicons-cube" class="w-4 h-4 text-dimmed flex-shrink-0" />
        <span class="text-default truncate font-mono text-xs">{{ data.image || 'No image' }}</span>
      </div>

      <!-- Ports -->
      <div v-if="data.ports && data.ports.length > 0" class="flex items-start space-x-2 text-sm">
        <UIcon name="i-heroicons-globe-alt" class="w-4 h-4 text-dimmed flex-shrink-0 mt-0.5" />
        <div class="flex flex-wrap gap-1">
          <UBadge
            v-for="port in data.ports.slice(0, 3)"
            :key="port.id"
            color="primary"
            variant="subtle"
            size="xs"
          >
            {{ port.hostPort || port.containerPort }}:{{ port.containerPort }}
          </UBadge>
          <UBadge
            v-if="data.ports.length > 3"
            color="neutral"
            variant="subtle"
            size="xs"
          >
            +{{ data.ports.length - 3 }}
          </UBadge>
        </div>
      </div>

      <!-- Environment Variables -->
      <div v-if="data.envVars && data.envVars.length > 0" class="flex items-center space-x-2 text-sm">
        <UIcon name="i-heroicons-key" class="w-4 h-4 text-dimmed flex-shrink-0" />
        <span class="text-muted text-xs">{{ data.envVars.length }} env var{{ data.envVars.length > 1 ? 's' : '' }}</span>
      </div>

      <!-- Volumes -->
      <div v-if="data.volumes && data.volumes.length > 0" class="flex items-center space-x-2 text-sm">
        <UIcon name="i-heroicons-circle-stack" class="w-4 h-4 text-dimmed flex-shrink-0" />
        <span class="text-muted text-xs">{{ data.volumes.length }} volume{{ data.volumes.length > 1 ? 's' : '' }}</span>
      </div>

      <!-- Restart Policy -->
      <div class="flex items-center space-x-2 text-sm">
        <UIcon name="i-heroicons-arrow-path" class="w-4 h-4 text-dimmed flex-shrink-0" />
        <span class="text-muted text-xs">{{ data.restartPolicy }}</span>
      </div>
      </div>
    </UCard>
  </div>
</template>
