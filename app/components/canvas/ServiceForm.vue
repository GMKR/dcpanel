<script setup lang="ts">
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { createService, updateService } from '~/composables/useServices'
import type { AppResponse } from '~/composables/useApps'
import type { ServiceCreateBody } from '../../../shared/types/apps.zod'

const props = defineProps<{
  appId: string
  service?: AppResponse['services'][0]
}>()

const emit = defineEmits<{
  close: []
  success: []
}>()

const queryClient = useQueryClient()

// Form state
const state = reactive<ServiceCreateBody>({
  name: props.service?.name || "",
  image: props.service?.image || "",
  restartPolicy: props.service?.restartPolicy || "on-failure",
  command: props.service?.command || undefined,
  ports: props.service?.ports || [],
  volumes: props.service?.volumes || [],
  envVars: props.service?.envVars || [],
  networks: props.service?.networks || [],
  dependencies: props.service?.dependencies || [],
  limits: props.service?.limits || undefined,
  healthCheck: props.service?.healthCheck || undefined,
});

// Mutations
const { mutate: create, isPending: isCreating } = useMutation({
  mutationFn: (data: ServiceCreateBody) => createService(props.appId, data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", props.appId] });
    emit("success");
    emit("close");
  },
});

const { mutate: update, isPending: isUpdating } = useMutation({
  mutationFn: (data: ServiceCreateBody) => {
    if (!props.service) throw new Error("No service to update");
    return updateService(props.appId, props.service.id, data);
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["apps", props.appId] });
    emit("success");
    emit("close");
  },
});

const handleSubmit = () => {
  if (props.service) {
    update(state);
  } else {
    create(state);
  }
};

const isPending = computed(() => isCreating || isUpdating);

// Port management
const addPort = () => {
  state.ports = state.ports || [];
  state.ports.push({
    containerPort: 8080,
    protocol: "tcp",
  });
};

const removePort = (index: number) => {
  state.ports?.splice(index, 1);
};

// Environment variable management
const addEnvVar = () => {
  state.envVars = state.envVars || [];
  state.envVars.push({
    key: "",
    value: "",
    isSecret: false,
  });
};

const removeEnvVar = (index: number) => {
  state.envVars?.splice(index, 1);
};

// Volume management
const addVolume = () => {
  state.volumes = state.volumes || [];
  state.volumes.push({
    name: "",
    type: "volume",
    target: "",
    readOnly: false,
  });
};

const removeVolume = (index: number) => {
  state.volumes?.splice(index, 1);
};
</script>

<template>
  <div class="p-6 max-h-[80vh] overflow-y-auto">
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-xl font-bold text-gray-900">
        {{ service ? 'Edit Service' : 'Add Service' }}
      </h2>
      <button @click="emit('close')" class="text-gray-400 hover:text-gray-600">
        <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
      </button>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-6">
      <!-- Basic Info -->
      <div class="space-y-4">
        <h3 class="text-sm font-semibold text-gray-900">Basic Information</h3>

        <UFormField label="Service Name" required>
          <UInput v-model="state.name" placeholder="my-service" />
        </UFormField>

        <UFormField label="Docker Image" required>
          <UInput v-model="state.image" placeholder="nginx:latest" />
        </UFormField>

        <UFormField label="Restart Policy">
          <USelect
            v-model="state.restartPolicy"
            :options="[
              { label: 'No', value: 'no' },
              { label: 'Always', value: 'always' },
              { label: 'On Failure', value: 'on-failure' },
              { label: 'Unless Stopped', value: 'unless-stopped' }
            ]"
          />
        </UFormField>

        <UFormField label="Command (optional)">
          <UInput v-model="state.command" placeholder="npm start" />
        </UFormField>
      </div>

      <!-- Ports -->
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h3 class="text-sm font-semibold text-gray-900">Ports</h3>
          <UButton size="xs" color="gray" variant="soft" icon="i-heroicons-plus" @click="addPort">
            Add Port
          </UButton>
        </div>

        <div v-for="(port, index) in state.ports" :key="index" class="flex gap-2 items-start">
          <UFormField label="Container Port" class="flex-1">
            <UInput v-model.number="port.containerPort" type="number" min="1" max="65535" />
          </UFormField>
          <UFormField label="Host Port" class="flex-1">
            <UInput v-model.number="port.hostPort" type="number" min="1" max="65535" placeholder="Auto" />
          </UFormField>
          <UFormField label="Protocol" class="w-24">
            <USelect
              v-model="port.protocol"
              :options="[
                { label: 'TCP', value: 'tcp' },
                { label: 'UDP', value: 'udp' }
              ]"
            />
          </UFormField>
          <UButton
            size="sm"
            color="red"
            variant="soft"
            icon="i-heroicons-trash"
            @click="removePort(index)"
            class="mt-6"
          />
        </div>
      </div>

      <!-- Environment Variables -->
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h3 class="text-sm font-semibold text-gray-900">Environment Variables</h3>
          <UButton size="xs" color="gray" variant="soft" icon="i-heroicons-plus" @click="addEnvVar">
            Add Variable
          </UButton>
        </div>

        <div v-for="(envVar, index) in state.envVars" :key="index" class="flex gap-2 items-start">
          <UFormField label="Key" class="flex-1">
            <UInput v-model="envVar.key" placeholder="DATABASE_URL" />
          </UFormField>
          <UFormField label="Value" class="flex-1">
            <UInput v-model="envVar.value" placeholder="postgres://..." :type="envVar.isSecret ? 'password' : 'text'" />
          </UFormField>
          <UFormField label="Secret" class="w-20">
            <UCheckbox v-model="envVar.isSecret" class="mt-2" />
          </UFormField>
          <UButton
            size="sm"
            color="red"
            variant="soft"
            icon="i-heroicons-trash"
            @click="removeEnvVar(index)"
            class="mt-6"
          />
        </div>
      </div>

      <!-- Volumes -->
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h3 class="text-sm font-semibold text-gray-900">Volumes</h3>
          <UButton size="xs" color="gray" variant="soft" icon="i-heroicons-plus" @click="addVolume">
            Add Volume
          </UButton>
        </div>

        <div v-for="(volume, index) in state.volumes" :key="index" class="space-y-2 p-3 border border-gray-200 rounded-lg">
          <div class="flex gap-2">
            <UFormField label="Name" class="flex-1">
              <UInput v-model="volume.name" placeholder="data" />
            </UFormField>
            <UFormField label="Type" class="w-32">
              <USelect
                v-model="volume.type"
                :options="[
                  { label: 'Volume', value: 'volume' },
                  { label: 'Bind', value: 'bind' },
                  { label: 'tmpfs', value: 'tmpfs' }
                ]"
              />
            </UFormField>
            <UButton
              size="sm"
              color="red"
              variant="soft"
              icon="i-heroicons-trash"
              @click="removeVolume(index)"
              class="mt-6"
            />
          </div>
          <div class="flex gap-2">
            <UFormField label="Source" class="flex-1">
              <UInput v-model="volume.source" placeholder="/host/path or volume-name" />
            </UFormField>
            <UFormField label="Target" class="flex-1">
              <UInput v-model="volume.target" placeholder="/container/path" />
            </UFormField>
            <UFormField label="Read Only" class="w-24">
              <UCheckbox v-model="volume.readOnly" class="mt-2" />
            </UFormField>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        <UButton color="gray" variant="soft" @click="emit('close')" :disabled="isPending">
          Cancel
        </UButton>
        <UButton type="submit" color="primary" :loading="isPending">
          {{ service ? 'Update Service' : 'Create Service' }}
        </UButton>
      </div>
    </form>
  </div>
</template>
