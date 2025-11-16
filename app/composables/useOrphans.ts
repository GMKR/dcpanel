export const useOrphansList = () => {
  return $fetch("/api/orphans");
};
export type OrphansListResponse = Awaited<ReturnType<typeof useOrphansList>>;
export type OrphanContainer = OrphansListResponse["orphans"][number];

export const useOrphansCleanup = (containerIds: string[]) => {
  return $fetch("/api/orphans/cleanup", {
    method: "POST",
    body: { containerIds },
  });
};
export type OrphansCleanupResponse = Awaited<ReturnType<typeof useOrphansCleanup>>;
