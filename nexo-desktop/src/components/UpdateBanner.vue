<template>
  <!-- Banner de actualización disponible, estilo "reload bar" anclado arriba. -->
  <div
    v-if="updaterStore.updateAvailable"
    class="fixed top-0 left-0 right-0 z-[100] flex items-center justify-center gap-4 bg-app-elevated hairline-b px-4 py-2"
  >
    <span class="text-[13px] text-app-textPrimary">
      Nueva versión disponible<span v-if="updaterStore.version">: v{{ updaterStore.version }}</span>
    </span>

    <span v-if="updaterStore.error" class="text-[12px] text-red-400">
      {{ updaterStore.error }}
    </span>

    <div v-if="updaterStore.isDownloading" class="flex items-center gap-2">
      <span class="text-[12px] text-app-textSecondary">Descargando... {{ updaterStore.downloadProgress }}%</span>
      <div class="w-32 h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
        <div
          class="h-full bg-app-accent transition-all duration-200"
          :style="{ width: updaterStore.downloadProgress + '%' }"
        ></div>
      </div>
    </div>

    <button
      v-else
      type="button"
      @click="updaterStore.installUpdate()"
      class="bg-app-accent hover:bg-app-accentHover text-white text-[12px] font-semibold px-3.5 py-1.5 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
    >
      Actualizar
    </button>

    <button
      type="button"
      @click="updaterStore.dismiss()"
      :disabled="updaterStore.isDownloading"
      class="text-app-textSecondary hover:text-white text-[15px] leading-none px-1 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
      aria-label="Cerrar"
    >
      ×
    </button>
  </div>
</template>

<script setup lang="ts">
import { useUpdaterStore } from '../stores/updater';

const updaterStore = useUpdaterStore();
</script>
