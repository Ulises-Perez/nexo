<template>
  <BaseModal
    :show="show"
    width="480px"
    panel-class="bg-app-elevated rounded-custom hairline-t hairline-r hairline-b hairline-l flex flex-col"
    title="Compartir pantalla"
    subtitle="Elegí la calidad antes de elegir qué compartir"
    @close="emit('close')"
  >
    <div class="px-6 flex flex-col max-h-[60vh] overflow-y-auto">
      <!-- Presets de calidad -->
      <div class="mb-4">
        <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Calidad</label>
        <div class="flex flex-col gap-2">
          <label
            v-for="preset in SCREEN_SHARE_PRESETS"
            :key="preset.id"
            class="flex items-center gap-3 p-3 rounded-custom cursor-pointer transition-colors"
            :class="presetId === preset.id ? 'bg-app-accent/15 border border-app-accent/30' : 'bg-app-sidebar hover:bg-white/[0.06] hairline-t hairline-r hairline-b hairline-l'"
          >
            <input type="radio" :value="preset.id" v-model="presetId" class="accent-app-accent" />
            <div class="min-w-0 flex-1">
              <p class="text-app-textPrimary font-medium text-sm flex items-center gap-2">
                {{ preset.label }}
                <span
                  v-if="preset.recommended"
                  class="text-[10px] font-bold uppercase tracking-wide text-app-accentText bg-app-accent/20 px-1.5 py-0.5 rounded"
                >
                  Recomendado
                </span>
              </p>
              <p class="text-app-textMuted text-xs">
                ~{{ formatMbps(preset.maxBitrateKbps) }} Mbps de subida por espectador · hasta {{ preset.maxWatchers }} espectadores
              </p>
            </div>
          </label>
        </div>
      </div>

      <!-- Optimizar para -->
      <div class="mb-4">
        <label class="block text-xs font-bold text-app-textSecondary uppercase tracking-widest mb-2">Optimizar para</label>
        <div class="flex bg-app-sidebar rounded-custom p-1 gap-1">
          <button
            type="button"
            @click="optimizeFor = 'motion'"
            class="flex-1 text-sm font-medium py-1.5 rounded-custom transition-colors"
            :class="optimizeFor === 'motion' ? 'bg-white/10 text-white' : 'text-app-textSecondary hover:text-white'"
          >
            Más fluido
          </button>
          <button
            type="button"
            @click="optimizeFor = 'detail'"
            class="flex-1 text-sm font-medium py-1.5 rounded-custom transition-colors"
            :class="optimizeFor === 'detail' ? 'bg-white/10 text-white' : 'text-app-textSecondary hover:text-white'"
          >
            Más nítido
          </button>
        </div>
      </div>

      <!-- Avanzado -->
      <div class="mb-4 hairline-t pt-3">
        <button
          type="button"
          @click="advancedOpen = !advancedOpen"
          class="flex items-center gap-1.5 text-xs font-bold text-app-textSecondary hover:text-white uppercase tracking-widest transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-3 w-3 transition-transform"
            :class="{ 'rotate-90': advancedOpen }"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd" />
          </svg>
          Avanzado
        </button>

        <div v-if="advancedOpen" class="mt-3">
          <label class="block text-xs text-app-textSecondary mb-1.5">Códec de video</label>
          <select
            v-model="codec"
            class="w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary text-sm rounded-custom px-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
          >
            <option value="auto">Automático</option>
            <option value="vp9">VP9</option>
            <option value="h264">H264</option>
            <option v-if="av1Supported" value="av1">AV1</option>
          </select>
        </div>
      </div>
    </div>

    <footer class="bg-black/20 hairline-t px-6 py-4 mt-2 flex justify-between items-center rounded-b-custom">
      <button
        type="button"
        @click="emit('close')"
        class="text-app-textSecondary hover:text-white px-4 py-2 font-medium transition-colors"
      >
        Cancelar
      </button>
      <div class="flex flex-col items-end gap-1">
        <button
          type="button"
          @click="confirm"
          class="bg-app-accent hover:bg-app-accentHover text-white px-6 py-2.5 rounded-custom font-medium transition-colors"
        >
          Compartir pantalla
        </button>
        <p class="text-app-textMuted text-[11px]">El audio del sistema se activa en el selector de Windows</p>
      </div>
    </footer>
  </BaseModal>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useScreenShareStore } from '../stores/screenShare';
import {
  SCREEN_SHARE_PRESETS,
  DEFAULT_SCREEN_SHARE_OPTIONS,
  type ScreenSharePresetId,
  type OptimizeFor,
  type ScreenCodec,
  type ScreenShareOptions,
} from '../lib/screenShare/presets';
import { detectAv1HardwareEncode } from '../lib/screenShare/codecs';
import BaseModal from './ui/BaseModal.vue';

// Dumb, prop-driven modal: it only assembles the chosen options and reports
// them up via `confirm`. It never calls a store action directly — the parent
// (VoicePanel.vue) owns starting the share.
const props = withDefaults(defineProps<{ show?: boolean }>(), { show: false });

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'confirm', options: ScreenShareOptions): void;
}>();

const screenShareStore = useScreenShareStore();

const presetId = ref<ScreenSharePresetId>(DEFAULT_SCREEN_SHARE_OPTIONS.presetId);
const optimizeFor = ref<OptimizeFor>(DEFAULT_SCREEN_SHARE_OPTIONS.optimizeFor);
const codec = ref<ScreenCodec>(DEFAULT_SCREEN_SHARE_OPTIONS.codec);
const advancedOpen = ref(false);
const av1Supported = ref(false);

const formatMbps = (kbps: number): string => {
  const mbps = kbps / 1000;
  return Number.isInteger(mbps) ? String(mbps) : mbps.toFixed(1);
};

// Reset fields from the last-used options every time the modal opens.
watch(
  () => props.show,
  (isShown) => {
    if (!isShown) return;
    const last = screenShareStore.lastOptions;
    presetId.value = last.presetId;
    optimizeFor.value = last.optimizeFor;
    codec.value = last.codec;
  }
);

onMounted(async () => {
  // 1080p60 preset numbers, per the hardware-probe contract.
  av1Supported.value = await detectAv1HardwareEncode(1920, 1080, 60, 6500);
});

const confirm = () => {
  emit('confirm', {
    presetId: presetId.value,
    optimizeFor: optimizeFor.value,
    codec: codec.value,
  });
};
</script>
