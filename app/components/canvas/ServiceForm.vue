<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import { useMutation, useQueryClient } from "@tanstack/vue-query";

const props = defineProps<{
  appId: string;
  service?: AppResponse["services"][number];
}>();

const emits = defineEmits<{
  success: [CreateServiceResponse | UpdateServiceResponse];
}>();

const queryClient = useQueryClient();

const state = reactive<Partial<ServiceCreateBody | ServiceUpdateBody>>({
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

const validationSchema = computed(() => {
  return props.service ? ServiceUpdateBodySchema : ServiceCreateBodySchema;
});

const { mutate: create, isPending: isCreating } = useMutation({
  mutationFn: (data: ServiceCreateBody) => createService(props.appId, data),
  onSuccess: (data) => {
    queryClient.invalidateQueries({ queryKey: ["apps", props.appId] });
    emits("success", data);
  },
});

const { mutate: update, isPending: isUpdating } = useMutation({
  mutationFn: (data: ServiceUpdateBody) => {
    if (!props.service) throw new Error("No service to update");
    return updateService(props.appId, props.service.id, data);
  },
  onSuccess: (data) => {
    queryClient.invalidateQueries({ queryKey: ["apps", props.appId] });
    emits("success", data);
  },
});

const onSubmit = (event: FormSubmitEvent<ServiceCreateBody | ServiceUpdateBody>) => {
  if (props.service) {
    update(event.data);
  } else {
    create(event.data as ServiceCreateBody);
  }
};

const isPending = computed(() => isCreating.value || isUpdating.value);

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

const restartPolicyOptions = [
  { label: "No", value: "no" },
  { label: "Always", value: "always" },
  { label: "On Failure", value: "on-failure" },
  { label: "Unless Stopped", value: "unless-stopped" },
];

const volumeTypeOptions = [
  { label: "Volume", value: "volume" },
  { label: "Bind", value: "bind" },
  { label: "tmpfs", value: "tmpfs" },
];

const protocolOptions = [
  { label: "TCP", value: "tcp" },
  { label: "UDP", value: "udp" },
];
</script>

<template>
  <UForm class="space-y-6" :schema="validationSchema" :state="state" @submit="onSubmit">
    <!-- Basic Info -->
    <div class="space-y-4">
      <h3 class="text-sm font-semibold text-highlighted">Basic Information</h3>

      <UFormField label="Service Name" required>
        <UInput v-model="state.name" placeholder="my-service" required autofocus />
      </UFormField>

      <UFormField label="Docker Image" required>
        <UInput v-model="state.image" placeholder="nginx:latest" required />
      </UFormField>

      <UFormField label="Restart Policy">
        <USelectMenu v-model="state.restartPolicy" :items="restartPolicyOptions" value-key="value" />
      </UFormField>

      <UFormField label="Command (optional)">
        <UInput v-model="state.command" placeholder="npm start" />
      </UFormField>
    </div>

    <!-- Ports -->
    <div class="space-y-4">
      <div class="flex justify-between items-center">
        <h3 class="text-sm font-semibold text-highlighted">Ports</h3>
        <UButton size="xs" color="neutral" variant="subtle" icon="i-heroicons-plus" @click="addPort">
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
          <USelectMenu v-model="port.protocol" :items="protocolOptions" value-key="value" />
        </UFormField>
        <UButton
          size="sm"
          color="error"
          variant="subtle"
          icon="i-heroicons-trash"
          class="mt-6"
          @click="removePort(index)"
        />
      </div>
    </div>

    <!-- Environment Variables -->
    <div class="space-y-4">
      <div class="flex justify-between items-center">
        <h3 class="text-sm font-semibold text-highlighted">Environment Variables</h3>
        <UButton size="xs" color="neutral" variant="subtle" icon="i-heroicons-plus" @click="addEnvVar">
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
          color="error"
          variant="subtle"
          icon="i-heroicons-trash"
          class="mt-6"
          @click="removeEnvVar(index)"
        />
      </div>
    </div>

    <!-- Volumes -->
    <div class="space-y-4">
      <div class="flex justify-between items-center">
        <h3 class="text-sm font-semibold text-highlighted">Volumes</h3>
        <UButton size="xs" color="neutral" variant="subtle" icon="i-heroicons-plus" @click="addVolume">
          Add Volume
        </UButton>
      </div>

      <div v-for="(volume, index) in state.volumes" :key="index" class="space-y-2 p-3 border border-default rounded-lg">
        <div class="flex gap-2">
          <UFormField label="Name" class="flex-1">
            <UInput v-model="volume.name" placeholder="data" />
          </UFormField>
          <UFormField label="Type" class="w-32">
            <USelectMenu v-model="volume.type" :items="volumeTypeOptions" value-key="value" />
          </UFormField>
          <UButton
            size="sm"
            color="error"
            variant="subtle"
            icon="i-heroicons-trash"
            class="mt-6"
            @click="removeVolume(index)"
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
    <div class="flex justify-end gap-3">
      <UButton type="submit" color="primary" :loading="isPending">
        {{ service ? "Update Service" : "Create Service" }}
      </UButton>
    </div>
  </UForm>
</template>
