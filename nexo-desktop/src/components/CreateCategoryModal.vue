<template>
  <BaseModal
    :show="show"
    width="440px"
    panel-class="bg-app-elevated rounded-custom hairline-t hairline-r hairline-b hairline-l flex flex-col"
    title="Crear categoría"
    subtitle="Las categorías agrupan tus canales"
    @close="$emit('cancel')"
  >
    <form @submit.prevent="handleSubmit" class="px-6 flex flex-col">
      <div class="mb-6 mt-2">
        <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Nombre de la categoría <span class="text-red-500">*</span></label>
        <input
          type="text"
          v-model="localName"
          required
          maxlength="50"
          autofocus
          placeholder="Nueva Categoría"
          class="w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary rounded-custom px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
        />
      </div>

      <footer class="bg-black/20 hairline-t -mx-6 px-6 py-4 mt-auto flex justify-between items-center rounded-b-custom">
        <button
          type="button"
          @click="$emit('cancel')"
          class="text-app-textSecondary hover:text-white px-4 py-2 font-medium transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          :disabled="!localName.trim() || isLoading"
          class="bg-app-accent hover:bg-app-accentHover text-white px-6 py-2.5 rounded-custom font-medium transition-colors disabled:opacity-50"
        >
          {{ isLoading ? 'Creando...' : 'Crear categoría' }}
        </button>
      </footer>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useCommunityStore } from '../stores/community';
import BaseModal from './ui/BaseModal.vue';
import { toast } from '../composables/useToast';

const props = defineProps<{
  show: boolean;
  communityId: string;
}>();

const emit = defineEmits<{
  (e: 'cancel'): void;
  (e: 'created'): void;
}>();

const communityStore = useCommunityStore();

const localName = ref('');
const isLoading = ref(false);

watch(() => props.show, (newVal) => {
  if (newVal) {
    localName.value = '';
  }
});

const handleSubmit = async () => {
  if (!localName.value.trim()) return;

  isLoading.value = true;
  const success = await communityStore.createCategory(props.communityId, localName.value);
  isLoading.value = false;

  if (success) {
    emit('created');
  } else {
    toast.error('Hubo un error al crear la categoría.');
  }
};
</script>
