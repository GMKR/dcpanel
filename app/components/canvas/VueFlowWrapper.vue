<script setup lang="ts">
import { VueFlow, useVueFlow, type Edge, type FitViewParams, type NodeDragEvent } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'

interface Props {
  nodes: CanvasNode[]
  edges: Edge[]
  nodeTypes: Record<string, Component>
  minZoom?: number
  maxZoom?: number
  fitViewOnInit?: boolean
}

withDefaults(defineProps<Props>(), {
  minZoom: 0.1,
  maxZoom: 2,
  fitViewOnInit: true,
})

// Client-side only rendering to prevent hydration mismatch
const isMounted = ref(false)
const isViewportReady = ref(false)

onMounted(() => {
  isMounted.value = true
  // Wait a bit for Vue Flow to initialize the viewport
  setTimeout(() => {
    isViewportReady.value = true
  }, 50)
})

const { onNodeDragStop, fitView } = useVueFlow()

// Handle node drag stop and emit to parent
onNodeDragStop((event) => {
  emit('node-drag-stop', event)
})

const emit = defineEmits<{
  'node-drag-stop': [event: NodeDragEvent]
}>()

// Safe fitView that waits for viewport
const safeFitView = (options?: FitViewParams) => {
  if (isViewportReady.value) {
    fitView(options)
  } else {
    // Wait for viewport to be ready
    setTimeout(() => safeFitView(options), 50)
  }
}

// Expose VueFlow methods to parent
defineExpose({
  onNodeDragStop,
  fitView: safeFitView
})
</script>

<template>
  <div v-if="isMounted" class="w-full h-full">
    <VueFlow
      :nodes="nodes"
      :edges="edges"
      :node-types="nodeTypes"
      :min-zoom="minZoom"
      :max-zoom="maxZoom"
      :fit-view-on-init="fitViewOnInit"
    >
      <Background pattern-color="rgb(var(--ui-color-neutral-300))" :gap="16" />
      <Controls />
      <MiniMap />
      
      <template v-for="(_, slot) in $slots" #[slot]="scope">
        <slot :name="slot" v-bind="scope || {}" />
      </template>
    </VueFlow>
  </div>
  <div v-else class="w-full h-full flex items-center justify-center bg-muted">
    <UIcon name="i-lucide-loader-circle" class="animate-spin text-2xl text-dimmed" />
  </div>
</template>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
@import '@vue-flow/controls/dist/style.css';
@import '@vue-flow/minimap/dist/style.css';

/* Dark mode styles for VueFlow */
.dark {
  /* Controls */
  .vue-flow__controls {
    background: rgb(var(--ui-color-neutral-800));
    border: 1px solid rgb(var(--ui-color-neutral-700));
  }

  .vue-flow__controls-button {
    background: rgb(var(--ui-color-neutral-800));
    border-bottom: 1px solid rgb(var(--ui-color-neutral-700));
    color: rgb(var(--ui-color-neutral-200));
  }

  .vue-flow__controls-button:hover {
    background: rgb(var(--ui-color-neutral-700));
  }

  .vue-flow__controls-button svg {
    fill: currentColor;
  }

  /* MiniMap */
  .vue-flow__minimap {
    background: rgb(var(--ui-color-neutral-800));
    border: 1px solid rgb(var(--ui-color-neutral-700));
  }

  .vue-flow__minimap-mask {
    fill: rgb(var(--ui-color-neutral-900) / 0.7);
  }

  .vue-flow__minimap-node {
    fill: rgb(var(--ui-color-neutral-700));
    stroke: rgb(var(--ui-color-neutral-600));
  }
}
</style>
