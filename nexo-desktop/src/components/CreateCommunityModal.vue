<template>
  <!-- Create/Join Community Modal -->
  <BaseModal
    :show="show"
    width="440px"
    panel-class="bg-app-elevated rounded-custom hairline-t hairline-r hairline-b hairline-l flex flex-col"
    :title="mode === 'create' ? 'Crea tu servidor' : 'Unirse a un servidor'"
    :subtitle="mode === 'create'
      ? 'Tu servidor es donde te reúnes con tus amigos. Crea el tuyo y empieza a hablar.'
      : 'Pegá el código de invitación que te compartieron para entrar.'"
    @close="$emit('cancel')"
  >
      <div class="px-6 flex gap-2 mb-2">
        <button
          type="button"
          @click="mode = 'create'"
          class="flex-1 py-2 rounded-custom text-sm font-medium transition-colors"
          :class="mode === 'create' ? 'bg-app-accent text-white' : 'bg-app-sidebar text-app-textSecondary hover:text-white'"
        >
          Crear
        </button>
        <button
          type="button"
          @click="mode = 'join'"
          class="flex-1 py-2 rounded-custom text-sm font-medium transition-colors"
          :class="mode === 'join' ? 'bg-app-accent text-white' : 'bg-app-sidebar text-app-textSecondary hover:text-white'"
        >
          Unirse
        </button>
      </div>

      <form v-if="mode === 'create'" @submit.prevent="handleSubmit" class="px-6 flex flex-col">
        <div class="mb-4">
          <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Icono del Servidor (URL)</label>
          <input
            type="text"
            v-model="localIcon"
            placeholder="https://ejemplo.com/icono.png"
            class="w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary rounded-custom px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
          />
        </div>

        <div class="mb-6">
          <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Nombre del Servidor <span class="text-red-500">*</span></label>
          <input
            type="text"
            v-model="localName"
            required
            placeholder="El servidor de Juan"
            class="w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary rounded-custom px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
          />
        </div>

        <footer class="bg-black/20 hairline-t -mx-6 px-6 py-4 mt-auto flex justify-between items-center rounded-b-custom">
          <button
            type="button"
            @click="$emit('cancel')"
            class="text-app-textSecondary hover:text-white px-4 py-2 font-medium transition-colors"
          >
            Atrás
          </button>
          <button
            type="submit"
            :disabled="!localName.trim() || isLoading"
            class="bg-app-accent hover:bg-app-accentHover text-white px-6 py-2.5 rounded-custom font-medium transition-colors disabled:opacity-50"
          >
            {{ isLoading ? 'Creando...' : 'Crear' }}
          </button>
        </footer>
      </form>

      <form v-else @submit.prevent="handleJoinSubmit" class="px-6 flex flex-col">
        <div class="mb-6">
          <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Código de invitación <span class="text-red-500">*</span></label>
          <input
            type="text"
            v-model="joinCode"
            required
            placeholder="Ej: 6JVGTO"
            class="w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary rounded-custom px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60 uppercase"
          />
        </div>

        <footer class="bg-black/20 hairline-t -mx-6 px-6 py-4 mt-auto flex justify-between items-center rounded-b-custom">
          <button
            type="button"
            @click="$emit('cancel')"
            class="text-app-textSecondary hover:text-white px-4 py-2 font-medium transition-colors"
          >
            Atrás
          </button>
          <button
            type="submit"
            :disabled="!joinCode.trim()"
            class="bg-app-accent hover:bg-app-accentHover text-white px-6 py-2.5 rounded-custom font-medium transition-colors disabled:opacity-50"
          >
            Unirse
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
}>();

const emit = defineEmits<{
  (e: 'cancel'): void;
  (e: 'created', communityId: string): void;
  (e: 'join', code: string): void;
}>();

const communityStore = useCommunityStore();

const mode = ref<'create' | 'join'>('create');
const localName = ref('');
const localIcon = ref('');
const joinCode = ref('');
const isLoading = ref(false);

watch(() => props.show, (newVal) => {
  if (newVal) {
    mode.value = 'create';
    localName.value = '';
    localIcon.value = '';
    joinCode.value = '';
  }
});

const handleSubmit = async () => {
  if (!localName.value.trim()) return;

  isLoading.value = true;
  const newId = await communityStore.createCommunity(localName.value, localIcon.value);
  isLoading.value = false;

  if (newId) {
    emit('created', newId);
  } else {
    toast.error('Hubo un error al crear la comunidad.');
  }
};

const handleJoinSubmit = () => {
  if (!joinCode.value.trim()) return;
  emit('join', joinCode.value.trim());
};
</script>
