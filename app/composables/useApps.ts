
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
