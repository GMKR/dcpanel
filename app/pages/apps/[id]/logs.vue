<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";

const appId = useRouteParams<string>("id");

// Fetch app data
const { data: app, suspense } = useQuery({
  queryKey: ["apps", appId],
  queryFn: () => fetchApp(appId.value),
});

const title = computed(() => app.value?.name ? `${app.value.name} - Logs` : "Application Logs");

useHead({
  title,
});

onServerPrefetch(async () => await suspense());

// Logs streaming
const { logs, isConnected, error, connect, disconnect, clear } = useAppLogsStream(appId.value);

// Auto-scroll to bottom
const logsContainerRef = useTemplateRef<HTMLDivElement>("logsContainer");
const autoScroll = ref(true);

watch(logs, () => {
  if (autoScroll.value && logsContainerRef.value) {
    nextTick(() => {
      if (logsContainerRef.value) {
        logsContainerRef.value.scrollTop = logsContainerRef.value.scrollHeight;
      }
    });
  }
});

// Handle scroll to detect manual scrolling
const handleScroll = () => {
  if (logsContainerRef.value) {
    const { scrollTop, scrollHeight, clientHeight } = logsContainerRef.value;
    const isAtBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 10;
    autoScroll.value = isAtBottom;
  }
};

// Connect on mount
onMounted(() => {
  connect();
});
</script>

<template>
  <div class="h-screen flex flex-col bg-muted">
    <!-- Header -->
    <div class="bg-elevated border-b border-default px-6 py-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-4">
          <NuxtLink :to="`/apps/${appId}`" class="text-dimmed hover:text-toned">
            <UIcon name="i-lucide-arrow-left" class="w-5 h-5" />
          </NuxtLink>
          <div v-if="app">
            <h1 class="text-2xl font-bold text-highlighted">{{ app.name }} - Logs</h1>
            <p class="text-sm text-muted">Real-time application logs</p>
          </div>
        </div>

        <!-- Controls -->
        <div class="flex items-center space-x-2">
          <UBadge
            :color="isConnected ? 'success' : 'error'"
            size="lg"
          >
            {{ isConnected ? 'Connected' : 'Disconnected' }}
          </UBadge>

          <UButton
            v-if="!isConnected"
            color="primary"
            variant="subtle"
            icon="i-lucide-refresh-ccw"
            @click="connect"
          >
            Reconnect
          </UButton>

          <UButton
            v-else
            color="neutral"
            variant="subtle"
            icon="i-lucide-circle-stop"
            @click="disconnect"
          >
            Disconnect
          </UButton>

          <UButton
            color="neutral"
            variant="subtle"
            icon="i-lucide-trash-2"
            @click="clear"
          >
            Clear
          </UButton>

          <UButton
            v-if="!autoScroll"
            color="primary"
            variant="subtle"
            icon="i-lucide-arrow-down"
            @click="() => {
              autoScroll = true;
              if (logsContainerRef) {
                logsContainerRef.scrollTop = logsContainerRef.scrollHeight;
              }
            }"
          >
            Scroll to Bottom
          </UButton>
        </div>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="px-6 py-3 bg-error/10 border-b border-error/20">
      <div class="flex items-center space-x-2">
        <UIcon name="i-lucide-alert-circle" class="w-5 h-5 text-error" />
        <span class="text-sm text-error">{{ error }}</span>
      </div>
    </div>

    <!-- Logs Container -->
    <div
      ref="logsContainer"
      class="flex-1 overflow-auto bg-neutral-950 p-4 font-mono text-sm text-neutral-200"
      @scroll="handleScroll"
    >
      <div v-if="logs.length === 0" class="flex items-center justify-center h-full">
        <div class="text-center">
          <UIcon name="i-lucide-file-text" class="mx-auto h-12 w-12 text-dimmed" />
          <h3 class="mt-2 text-sm font-medium text-toned">No logs yet</h3>
          <p class="mt-1 text-sm text-muted">
            {{ isConnected ? 'Waiting for logs...' : 'Connect to start streaming logs' }}
          </p>
        </div>
      </div>
      <div v-else>
        <div v-for="(log, index) in logs" :key="index" class="whitespace-pre-wrap break-words">
          {{ log }}
        </div>
      </div>
    </div>
  </div>
</template>
