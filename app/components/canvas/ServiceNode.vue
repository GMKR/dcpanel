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
  <div class="min-w-[320px] p-4">
    <UCard>
      <!-- Node Header -->
      <template #header>
        <div class="flex items-center justify-between">
        <div class="flex items-center space-x-3 flex-1 min-w-0">
          <div :class="['w-3 h-3 rounded-full flex-shrink-0', getStatusColor()]" />
          <h3 class="font-semibold text-highlighted truncate text-lg">{{ data.name }}</h3>
        </div>
          <div class="flex items-center space-x-2">
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-settings"
              title="Configure service"
              @click.stop="emits('configure')"
            />
            <UButton
              color="error"
              variant="ghost"
              size="sm"
              icon="i-lucide-trash-2"
              title="Delete service"
              @click.stop="emits('delete')"
            />
          </div>
        </div>
      </template>

      <!-- Node Body -->
      <div class="space-y-3">
      <!-- Image -->
      <div class="flex items-center space-x-3 text-base">
        <UIcon name="i-lucide-layers" class="w-5 h-5 text-dimmed flex-shrink-0" />
        <span class="text-default truncate font-mono text-sm">{{ data.image || 'No image' }}</span>
      </div>

      <!-- Ports -->
      <div v-if="data.ports && data.ports.length > 0" class="flex items-start space-x-3 text-base">
        <UIcon name="i-lucide-globe" class="w-5 h-5 text-dimmed flex-shrink-0 mt-0.5" />
        <div class="flex flex-wrap gap-2">
          <UBadge
            v-for="port in data.ports.slice(0, 3)"
            :key="port.id"
            color="primary"
            variant="subtle"
            size="sm"
          >
            {{ port.hostPort || port.containerPort }}:{{ port.containerPort }}
          </UBadge>
          <UBadge
            v-if="data.ports.length > 3"
            color="neutral"
            variant="subtle"
            size="sm"
          >
            +{{ data.ports.length - 3 }}
          </UBadge>
        </div>
      </div>

      <!-- Environment Variables -->
      <div v-if="data.envVars && data.envVars.length > 0" class="flex items-center space-x-3 text-base">
        <UIcon name="i-lucide-key" class="w-5 h-5 text-dimmed flex-shrink-0" />
        <span class="text-muted text-sm">{{ data.envVars.length }} env var{{ data.envVars.length > 1 ? 's' : '' }}</span>
      </div>

      <!-- Volumes -->
      <div v-if="data.volumes && data.volumes.length > 0" class="flex items-center space-x-3 text-base">
        <UIcon name="i-lucide-circle-stack" class="w-5 h-5 text-dimmed flex-shrink-0" />
        <span class="text-muted text-sm">{{ data.volumes.length }} volume{{ data.volumes.length > 1 ? 's' : '' }}</span>
      </div>

      <!-- Restart Policy -->
      <div class="flex items-center space-x-3 text-base">
        <UIcon name="i-lucide-refresh-cw" class="w-5 h-5 text-dimmed flex-shrink-0" />
        <span class="text-muted text-sm">{{ data.restartPolicy }}</span>
      </div>
      </div>
    </UCard>
  </div>
</template>
