
// API calls only - no tanstack query
export function fetchApps() {
  return $fetch('/api/apps')
}

export function fetchApp(appId: string) {
  return $fetch(`/api/apps/${appId}`)
}

export function createApp(data: AppCreateBody) {
  return $fetch('/api/apps', {
    method: 'POST',
    body: data
  })
}

  export function updateApp(appId: string, data: AppUpdateBody) {
  return $fetch(`/api/apps/${appId}`, {
    method: 'PUT',
    body: data
  })
}

export function fetchAppStatus(appId: string) {
  return $fetch(`/api/apps/${appId}/status`)
}

export function deployApp(appId: string) {
  return $fetch(`/api/apps/${appId}/deploy`, {
    method: 'POST'
  })
}

export function restartApp(appId: string) {
  return $fetch(`/api/apps/${appId}/restart`, {
    method: 'POST'
  })
}

export function stopApp(appId: string) {
  return $fetch(`/api/apps/${appId}/stop`, {
    method: 'POST'
  })
}

export function fetchAppLogs(appId: string) {
  return $fetch(`/api/apps/${appId}/logs`)
}

export function useAppLogsStream(appId: string) {
  const logs = ref<string[]>([]);
  const isConnected = ref(false);
  const error = ref<string | null>(null);
  let eventSource: EventSource | null = null;

  const connect = () => {
    if (eventSource) {
      return;
    }

    error.value = null;
    const url = `/apps/${appId}/logs`;

    eventSource = new EventSource(url);

    eventSource.onopen = () => {
      isConnected.value = true;
    };

    eventSource.onmessage = (event) => {
      if (event.data) {
        logs.value.push(event.data);
      }
    };

    eventSource.onerror = () => {
      isConnected.value = false;
      error.value = "Connection lost. Retrying...";
      disconnect();
    };
  };

  const disconnect = () => {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
      isConnected.value = false;
    }
  };

  const clear = () => {
    logs.value = [];
  };

  onUnmounted(() => {
    disconnect();
  });

  return {
    logs: readonly(logs),
    isConnected: readonly(isConnected),
    error: readonly(error),
    connect,
    disconnect,
    clear,
  };
}

export function fetchAppDeploymentStatus(appId: string) {
  return $fetch(`/api/apps/${appId}/deployment-status`)
}

export type AppsListResponse = Awaited<ReturnType<typeof fetchApps>>;
export type AppResponse = Awaited<ReturnType<typeof fetchApp>>;
export type AppCreateResponse = Awaited<ReturnType<typeof createApp>>;
export type AppUpdateResponse = Awaited<ReturnType<typeof updateApp>>;
export type AppStatusResponse = Awaited<ReturnType<typeof fetchAppStatus>>;
export type DeployAppResponse = Awaited<ReturnType<typeof deployApp>>;
export type RestartAppResponse = Awaited<ReturnType<typeof restartApp>>;
export type StopAppResponse = Awaited<ReturnType<typeof stopApp>>;
export type AppLogsResponse = Awaited<ReturnType<typeof fetchAppLogs>>;
export type AppDeploymentStatusResponse = Awaited<ReturnType<typeof fetchAppDeploymentStatus>>;
