<template>
  <button
    v-bind="$attrs"
    type="button"
    class="transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
    :class="screenShareStore.isSharing ? 'text-emerald-400 bg-emerald-500/10' : idleClass"
    :title="label"
    :aria-label="label"
    :aria-pressed="screenShareStore.isSharing"
    @click="toggleShare"
  >
    <svg xmlns="http://www.w3.org/2000/svg" :class="iconClass" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  </button>

  <ScreenShareQualityModal
    :show="showQualityPicker"
    @close="showQualityPicker = false"
    @confirm="onQualityConfirm"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useScreenShareStore } from '../stores/screenShare';
import type { ScreenShareOptions } from '../lib/screenShare/presets';
import ScreenShareQualityModal from './ScreenShareQualityModal.vue';

// El fragmento (botón + modal) no hereda atributos solo: el padre pasa las
// clases que cambian entre el panel de voz y la barra lateral.
defineProps<{
  idleClass: string;
  iconClass: string;
}>();

defineOptions({ inheritAttrs: false });

const screenShareStore = useScreenShareStore();
const showQualityPicker = ref(false);

const label = computed(() => (screenShareStore.isSharing ? 'Dejar de compartir pantalla' : 'Compartir pantalla'));

const toggleShare = () => {
  if (screenShareStore.isSharing) {
    screenShareStore.stopSharing();
  } else {
    showQualityPicker.value = true;
  }
};

const onQualityConfirm = (options: ScreenShareOptions) => {
  showQualityPicker.value = false;
  screenShareStore.startSharing(options);
};
</script>
