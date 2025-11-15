export function getServiceRoutes(serviceId: string) {
  return $fetch(`/api/services/${serviceId}/routes`);
}

export function createServiceRoute(serviceId: string, data: ServiceRouteCreateBody) {
  return $fetch(`/api/services/${serviceId}/routes`, {
    method: 'POST',
    body: data,
  });
}

export function updateServiceRoute(serviceId: string, routeId: string, data: ServiceRouteUpdateBody) {
  return $fetch(`/api/services/${serviceId}/routes/${routeId}`, {
    method: 'PATCH',
    body: data,
  });
}

export function deleteServiceRoute(serviceId: string, routeId: string) {
  return $fetch(`/api/services/${serviceId}/routes/${routeId}`, {
    method: 'DELETE',
  });
}

export type ServiceRoutesResponse = Awaited<ReturnType<typeof getServiceRoutes>>;
export type ServiceRouteItem = NonNullable<ServiceRoutesResponse>[number];
export type CreateServiceRouteResponse = Awaited<ReturnType<typeof createServiceRoute>>;
export type UpdateServiceRouteResponse = Awaited<ReturnType<typeof updateServiceRoute>>;
export type DeleteServiceRouteResponse = Awaited<ReturnType<typeof deleteServiceRoute>>;
