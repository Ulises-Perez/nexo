<template>
  <BaseModal
    :show="show"
    width="460px"
    panel-class="bg-app-elevated rounded-custom hairline-t hairline-r hairline-b hairline-l flex flex-col"
    title="Crear canal"
    :subtitle="categoryName ? `en ${categoryName}` : undefined"
    @close="$emit('cancel')"
  >
      <form @submit.prevent="handleSubmit" class="px-6 flex flex-col">
        <!-- Tipo de canal -->
        <div class="mb-4">
          <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Tipo de canal</label>
          <div class="flex flex-col gap-2">
            <label
              class="flex items-center gap-3 p-3 rounded-custom cursor-pointer transition-colors"
              :class="localType === 'text' ? 'bg-app-accent/15 border border-app-accent/30' : 'bg-app-sidebar hover:bg-white/[0.06] hairline-t hairline-r hairline-b hairline-l'"
            >
              <input type="radio" value="text" v-model="localType" class="accent-app-accent" />
              <span class="text-app-textMuted text-xl font-normal">#</span>
              <div>
                <p class="text-app-textPrimary font-medium text-sm">Texto</p>
                <p class="text-app-textMuted text-xs">Envía mensajes, imágenes y archivos</p>
              </div>
            </label>
            <label
              class="flex items-center gap-3 p-3 rounded-custom cursor-pointer transition-colors"
              :class="localType === 'voice' ? 'bg-app-accent/15 border border-app-accent/30' : 'bg-app-sidebar hover:bg-white/[0.06] hairline-t hairline-r hairline-b hairline-l'"
            >
              <input type="radio" value="voice" v-model="localType" class="accent-app-accent" />
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-app-textMuted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
              <div>
                <p class="text-app-textPrimary font-medium text-sm">Voz</p>
                <p class="text-app-textMuted text-xs">Habla por voz con los miembros</p>
              </div>
            </label>
          </div>
        </div>

        <!-- Nombre -->
        <div class="mb-4">
          <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Nombre del canal <span class="text-red-500">*</span></label>
          <input
            type="text"
            v-model="localName"
            required
            maxlength="50"
            :placeholder="localType === 'voice' ? 'Sala General' : 'nuevo-canal'"
            class="w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary rounded-custom px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
          />
        </div>

        <!-- Categoría -->
        <div class="mb-6">
          <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Categoría</label>
          <select
            v-model="localCategoryId"
            class="w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary rounded-custom px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
          >
            <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
          </select>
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
            :disabled="!localName.trim() || !localCategoryId || isLoading"
            class="bg-app-accent hover:bg-app-accentHover text-white px-6 py-2.5 rounded-custom font-medium transition-colors disabled:opacity-50"
          >
            {{ isLoading ? 'Creando...' : 'Crear canal' }}
          </button>
        </footer>
      </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useCommunityStore } from '../stores/community';
import type { Category } from '../stores/community';
import BaseModal from './ui/BaseModal.vue';
import { toast } from '../composables/useToast';

const props = defineProps<{
  show: boolean;
  communityId: string;
  categories: Category[];
  preselectedCategoryId?: string;
}>();

const emit = defineEmits<{
  (e: 'cancel'): void;
  (e: 'created'): void;
}>();

const communityStore = useCommunityStore();

const localName = ref('');
const localType = ref<'text' | 'voice'>('text');
const localCategoryId = ref('');
const isLoading = ref(false);

const categoryName = computed(() =>
  props.categories.find(c => c.id === localCategoryId.value)?.name ?? ''
);

watch(() => props.show, (newVal) => {
  if (newVal) {
    localName.value = '';
    localType.value = 'text';
    localCategoryId.value = props.preselectedCategoryId || props.categories[0]?.id || '';
  }
});

const handleSubmit = async () => {
  if (!localName.value.trim() || !localCategoryId.value) return;

  isLoading.value = true;
  const success = await communityStore.createChannel(
    props.communityId,
    localCategoryId.value,
    localName.value,
    localType.value
  );
  isLoading.value = false;

  if (success) {
    emit('created');
  } else {
    toast.error('Hubo un error al crear el canal.');
  }
};
</script>
