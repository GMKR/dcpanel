export function createService(appId: string, data: ServiceCreateBody) {
  return $fetch(`/api/apps/${appId}/services`, {
    method: 'POST',
    body: data
  })
}

export function configureService(appId: string, serviceId: string, data: ServiceConfigureBody) {
  return $fetch(`/api/apps/${appId}/services/${serviceId}`, {
    method: 'PUT',
    body: data
  })
}

export function updateService(appId: string, serviceId: string, data: ServiceUpdateBody) {
  return $fetch(`/api/apps/${appId}/services/${serviceId}`, {
    method: 'PUT',
    body: data
  })
}

export function deleteService(appId: string, serviceId: string) {
  return $fetch(`/api/apps/${appId}/services/${serviceId}`, {
    method: 'DELETE'
  })
}

export type CreateServiceResponse = Awaited<ReturnType<typeof createService>>;
export type ConfigureServiceResponse = Awaited<ReturnType<typeof configureService>>;
export type UpdateServiceResponse = Awaited<ReturnType<typeof updateService>>;
export type DeleteServiceResponse = Awaited<ReturnType<typeof deleteService>>;
