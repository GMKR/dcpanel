<script setup lang="ts">
import { useMutation, useQueryClient } from "@tanstack/vue-query";

const props = defineProps<{
  registry: RegistryListItem;
}>();

const isEditModalOpen = ref(false);
const queryClient = useQueryClient();
const toast = useToast();

const { mutate: deleteRegistryMutation, isPending: isDeleting } = useMutation({
  mutationFn: () => {
    if (!props.registry.id) {
      throw new Error("Registry ID is required");
    }
    return deleteRegistry(props.registry.id);
  },
  onSuccess: () => {
    toast.add({
      title: "Registry deleted",
      color: "success",
    });
    queryClient.invalidateQueries({ queryKey: ["registries"] });
  },
  onError: (error: Error) => {
    toast.add({
      title: "Error",
      description: error.message,
      color: "error",
    });
  },
});

const items = [
  [
    {
      label: "Edit",
      icon: "i-lucide-pencil",
      click: () => {
        isEditModalOpen.value = true;
      },
    },
  ],
  [
    {
      label: "Delete",
      icon: "i-lucide-trash-2",
      color: "error" as const,
      click: () => {
        if (confirm(`Are you sure you want to delete the registry "${props.registry.name}"?`)) {
          deleteRegistryMutation();
        }
      },
    },
  ],
];

function handleEditSuccess(_registry: RegistryUpdateResponse) {
  isEditModalOpen.value = false;
}
</script>

<template>
  <div>
    <UDropdownMenu :items="items" :disabled="isDeleting">
      <UButton
        icon="i-lucide-ellipsis"
        variant="ghost"
        size="sm"
        :loading="isDeleting"
      />
    </UDropdownMenu>

    <UModal
      v-model:open="isEditModalOpen"
      title="Edit Registry"
      description="Update Docker registry configuration"
    >
      <template #body>
        <RegistryForm :registry="registry" @success="handleEditSuccess" />
      </template>
    </UModal>
  </div>
</template>
