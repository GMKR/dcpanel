<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import { useMutation, useQueryClient } from "@tanstack/vue-query";

const props = defineProps<{
  appId: string;
  service?: AppResponse["services"][number];
}>();

const emits = defineEmits<{
  success: [ConfigureServiceResponse];
  close: [];
}>();

const queryClient = useQueryClient();

const state = reactive<Partial<ServiceConfigureBody>>({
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

const { mutate: configure, isPending } = useMutation({
  mutationFn: (data: ServiceConfigureBody) => {
    if (!props.service) throw new Error("No service to configure");
    return configureService(props.appId, props.service.id, data);
  },
  onSuccess: (data) => {
    queryClient.invalidateQueries({ queryKey: ["apps", props.appId] });
    emits("success", data);
    emits("close");
  },
});

const onSubmit = (event: FormSubmitEvent<ServiceConfigureBody>) => {
  configure(event.data);
};

// Define tabs items
const tabsItems = [
  {
    label: 'Basic Info',
    icon: 'i-lucide-settings',
    slot: 'basic'
  },
  {
    label: 'Ports',
    icon: 'i-lucide-globe-alt',
    slot: 'ports'
  },
  {
    label: 'Environment',
    icon: 'i-lucide-key',
    slot: 'env'
  },
  {
    label: 'Volumes',
    icon: 'i-lucide-circle-stack',
    slot: 'volumes'
  },
  {
    label: 'Networks',
    icon: 'i-lucide-network',
    slot: 'networks'
  },
  {
    label: 'Dependencies',
    icon: 'i-lucide-git-branch',
    slot: 'dependencies'
  }
];
</script>

<template>
  <UForm :schema="ServiceConfigureBodySchema" :state="state" @submit="onSubmit">
    <!-- Tabs for different configuration sections -->
    <UTabs :items="tabsItems" class="w-full">
      <!-- Basic Information Tab -->
      <template #basic>
        <CanvasServiceBasicInfoForm v-model="state" />
      </template>

      <!-- Ports Tab -->
      <template #ports>
        <CanvasServicePortsForm v-model="state.ports" />
      </template>

      <!-- Environment Variables Tab -->
      <template #env>
        <CanvasServiceEnvVarsForm v-model="state.envVars" />
      </template>

      <!-- Volumes Tab -->
      <template #volumes>
        <CanvasServiceVolumesForm v-model="state.volumes" />
      </template>

      <!-- Networks Tab (Coming Soon) -->
      <template #networks>
        <div class="text-center py-12">
          <UIcon name="i-lucide-network" class="w-12 h-12 text-muted mx-auto mb-4" />
          <h3 class="text-lg font-semibold text-highlighted mb-2">Networks Configuration</h3>
          <p class="text-muted max-w-md mx-auto">
            Network configuration will be available soon. You'll be able to connect services to custom networks and manage network settings.
          </p>
        </div>
      </template>

      <!-- Dependencies Tab (Coming Soon) -->
      <template #dependencies>
        <div class="text-center py-12">
          <UIcon name="i-lucide-git-branch" class="w-12 h-12 text-muted mx-auto mb-4" />
          <h3 class="text-lg font-semibold text-highlighted mb-2">Service Dependencies</h3>
          <p class="text-muted max-w-md mx-auto">
            Service dependencies will be available soon. You'll be able to define startup order and dependencies between services.
          </p>
        </div>
      </template>
    </UTabs>

    <!-- Footer Actions -->
    <template #footer>
      <div class="flex justify-between items-center w-full">
        <UButton color="neutral" variant="subtle" @click="emits('close')">
          Cancel
        </UButton>
        <UButton color="primary" :loading="isPending" @click="onSubmit">
          Save Configuration
        </UButton>
      </div>
    </template>
  </UForm>
</template>