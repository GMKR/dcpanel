
// API calls only - no tanstack query
export function fetchRegistries(query?: RegistryListQuery) {
  return $fetch("/api/registries", { query });
}

export function fetchRegistry(registryId: string) {
  return $fetch(`/api/registries/${registryId}`);
}

export function createRegistry(data: RegistryCreateBody) {
  return $fetch("/api/registries", {
    method: "POST",
    body: data,
  });
}

export function updateRegistry(registryId: string, data: RegistryUpdateBody) {
  return $fetch(`/api/registries/${registryId}`, {
    method: "PATCH",
    body: data,
  });
}

export function deleteRegistry(registryId: string) {
  return $fetch(`/api/registries/${registryId}`, {
    method: "DELETE",
  });
}

export type RegistriesListResponse = Awaited<ReturnType<typeof fetchRegistries>>;
export type RegistryResponse = Awaited<ReturnType<typeof fetchRegistry>>;
export type RegistryCreateResponse = Awaited<ReturnType<typeof createRegistry>>;
export type RegistryUpdateResponse = Awaited<ReturnType<typeof updateRegistry>>;
export type RegistryListItem = NonNullable<RegistriesListResponse["results"][number]>;
