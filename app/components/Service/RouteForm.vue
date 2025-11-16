<script setup lang='ts'>
import type { FormSubmitEvent } from "@nuxt/ui";
import { useMutation, useQueryClient } from "@tanstack/vue-query";

const props = defineProps<{
  appId: string;
  serviceId: string;
  route?: ServiceRouteItem;
}>();

const state = reactive({
  type: props.route?.type || 'domain',
  domain: props.route?.domain || undefined,
  path: props.route?.path || undefined,
  priority: props.route?.priority || 0,
  tlsEnabled: props.route?.tlsEnabled || true,
  targetPort: props.route?.targetPort || undefined,
  stripPrefix: props.route?.stripPrefix || false,
});

const validationSchema = computed(() => {
  return props.route ? ServiceRouteUpdateBodySchema : ServiceRouteCreateBodySchema;
});

const emits = defineEmits<{
  success: [CreateServiceRouteResponse | UpdateServiceRouteResponse];
}>();

const toast = useToast();
const queryClient = useQueryClient();

const { mutate, isPending } = useMutation({
  mutationFn: (data: ServiceRouteCreateBody | ServiceRouteUpdateBody) => {
    if (props.route) {
      return updateServiceRoute(props.appId, props.serviceId, props.route.id, data as ServiceRouteUpdateBody);
    } else {
      return createServiceRoute(props.appId, props.serviceId, data as ServiceRouteCreateBody);
    }
  },
  onSuccess: (route) => {
    toast.add({
      title: props.route ? "Route updated" : "Route created",
      color: "success",
    });
    queryClient.invalidateQueries({ queryKey: ["service-routes", props.appId, props.serviceId] });
    emits('success', route);
  },
  onError: (error: Error) => {
    toast.add({
      title: "Error",
      description: error.message || "Failed to save route",
      color: "error",
    });
  },
});

const onSubmit = (event: FormSubmitEvent<Record<string, unknown>>) => {
  mutate(event.data);
};
</script>

<template>
  <UForm :state="state" :schema="validationSchema" class="space-y-4" @submit="onSubmit">
    <UFormField label="Type" name="type" required>
      <USelectMenu
        v-model="state.type"
        :items="[
          { label: 'Domain', value: 'domain' },
          { label: 'Path', value: 'path' }
        ]"
        value-key="value"
        class="w-full"
      />
    </UFormField>

    <UFormField label="Domain" name="domain" :required="state.type === 'domain'">
      <UInput
        v-model="state.domain"
        placeholder="app.example.com"
      />
    </UFormField>

    <UFormField v-if="state.type === 'path'" label="Path" name="path" required>
      <UInput
        v-model="state.path"
        placeholder="/api"
      />
    </UFormField>

    <UFormField label="Target Port" name="targetPort" required>
      <UInput
        v-model.number="state.targetPort"
        type="number"
        placeholder="3000"
      />
    </UFormField>

    <UFormField label="Priority" name="priority">
      <UInput
        v-model.number="state.priority"
        type="number"
        placeholder="0"
      />
    </UFormField>

    <UFormField label="SSL/TLS" name="tlsEnabled">
      <USwitch v-model="state.tlsEnabled">
        <template #label>
          Enable HTTPS (Let's Encrypt)
        </template>
      </USwitch>
    </UFormField>

    <UFormField v-if="state.type === 'path'" label="Strip Prefix" name="stripPrefix">
      <USwitch v-model="state.stripPrefix">
        <template #label>
          Strip path prefix when forwarding
        </template>
      </USwitch>
    </UFormField>

    <div class="flex gap-3">
      <UButton type="submit" :loading="isPending">
        {{ route ? 'Update Route' : 'Create Route' }}
      </UButton>
    </div>
  </UForm>
</template>
