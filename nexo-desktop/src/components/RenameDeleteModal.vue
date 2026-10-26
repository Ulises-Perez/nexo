<template>
  <BaseModal
    :show="show"
    width="480px"
    panel-class="bg-app-elevated rounded-custom hairline-t hairline-r hairline-b hairline-l flex flex-col"
    :title="title"
    :subtitle="subtitle"
    @close="$emit('close')"
  >
    <div class="flex-1 overflow-y-auto p-6">
      <div class="mb-6 max-w-md">
        <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">{{ nameLabel }}</label>
        <input
          type="text"
          v-model="localName"
          maxlength="50"
          class="w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary rounded-custom px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
        />
        <p v-if="hint" class="text-[11px] text-app-textMuted mt-1">{{ hint }}</p>
      </div>

      <button
        @click="$emit('save', localName)"
        :disabled="!localName.trim() || saving"
        class="bg-app-accent hover:bg-app-accentHover text-white px-5 py-2 rounded-custom font-medium transition-colors disabled:opacity-50"
      >
        {{ saving ? 'Guardando...' : 'Guardar cambios' }}
      </button>

      <!-- Zona de peligro -->
      <div class="mt-10 border border-red-500/30 rounded-custom p-4 max-w-md">
        <h3 class="text-sm font-bold text-red-400 mb-1">Zona de peligro</h3>
        <p class="text-xs text-app-textSecondary mb-3">{{ deleteWarning }}</p>
        <button
          @click="$emit('delete')"
          :disabled="deleting"
          class="bg-red-500/10 border border-red-500/40 text-red-400 hover:bg-red-500/20 px-4 py-2 rounded-custom font-medium text-sm transition-colors disabled:opacity-50"
        >
          {{ deleting ? 'Eliminando...' : deleteLabel }}
        </button>
      </div>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import BaseModal from './ui/BaseModal.vue';

const props = withDefaults(
  defineProps<{
    show: boolean;
    title: string;
    subtitle?: string;
    name: string;
    nameLabel: string;
    hint?: string;
    deleteLabel: string;
    deleteWarning: string;
    saving?: boolean;
    deleting?: boolean;
  }>(),
  { saving: false, deleting: false }
);

defineEmits<{
  (e: 'close'): void;
  (e: 'save', name: string): void;
  (e: 'delete'): void;
}>();

const localName = ref('');

watch(() => props.show, (newVal) => {
  if (newVal) localName.value = props.name;
});
</script>
