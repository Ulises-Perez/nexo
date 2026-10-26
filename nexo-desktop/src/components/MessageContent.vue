<template>
  <div class="message-content-wrapper">
    <!-- Text content -->
    <p
      v-if="content"
      class="text-[13px] text-app-textPrimary leading-relaxed break-words whitespace-pre-wrap"
    >{{ decodeHtmlEntities(content) }}</p>

    <!-- Attachments -->
    <div v-if="attachments && attachments.length > 0" class="mt-1.5 flex flex-col gap-1.5">
      <template v-for="attachment in attachments" :key="attachment.id">

        <!-- IMAGE -->
        <div
          v-if="attachment.type === 'image'"
          class="mt-1 max-w-md rounded-custom overflow-hidden hairline-t hairline-r hairline-b hairline-l bg-black/40 group/img"
        >
          <div class="relative overflow-hidden aspect-video bg-app-window cursor-pointer" @click="openLightbox(attachment.url)">
            <img
              :src="attachment.url"
              :alt="attachment.name ? decodeHtmlEntities(attachment.name) : 'Imagen'"
              class="w-full h-full object-cover opacity-90 group-hover/img:scale-[1.02] transition-transform duration-300 ease-out"
              loading="lazy"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
            <div class="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
              <span v-if="attachment.name" class="text-[11px] font-mono text-white/90 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded border border-white/10 truncate">
                {{ decodeHtmlEntities(attachment.name) }}
              </span>
              <span v-if="imageDims(attachment)" class="text-[10px] font-mono text-white/60 shrink-0">{{ imageDims(attachment) }}</span>
            </div>
          </div>
          <div class="px-3 py-2 flex items-center justify-between gap-2 bg-white/[0.02]">
            <div class="flex items-center gap-2 text-[11.5px] text-app-textSecondary min-w-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-app-accentText shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span class="truncate">{{ attachment.name ? decodeHtmlEntities(attachment.name) : 'Imagen' }}</span>
            </div>
            <button type="button" class="text-[11px] text-app-accentText hover:underline font-mono shrink-0" @click="openLightbox(attachment.url)">Abrir original</button>
          </div>
        </div>

        <!-- VIDEO -->
        <div
          v-else-if="attachment.type === 'video'"
          class="rounded-custom overflow-hidden max-w-[450px] bg-black/20 hairline-t hairline-r hairline-b hairline-l"
        >
          <video
            :src="attachment.url"
            controls
            preload="metadata"
            class="w-full max-h-[350px] rounded-t-custom"
          >
            Tu navegador no soporta el elemento de video.
          </video>
          <div v-if="attachment.name || attachment.size" class="flex items-center gap-2 px-3 py-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-app-textMuted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span v-if="attachment.name" class="text-[12px] text-app-textSecondary truncate">{{ decodeHtmlEntities(attachment.name) }}</span>
            <span v-if="attachment.size" class="text-[11px] font-mono text-app-textMuted ml-auto flex-shrink-0">{{ formatFileSize(attachment.size) }}</span>
          </div>
        </div>

        <!-- AUDIO -->
        <div
          v-else-if="attachment.type === 'audio'"
          class="rounded-custom bg-app-elevated hairline-t hairline-r hairline-b hairline-l max-w-[400px] overflow-hidden px-4 py-3"
        >
          <audio :src="attachment.url" controls preload="metadata" class="w-full max-w-[400px]"></audio>
          <div class="flex items-center gap-2 mt-1.5">
            <span v-if="attachment.name" class="text-[13px] text-app-textSecondary font-medium truncate">{{ decodeHtmlEntities(attachment.name) }}</span>
            <span v-else class="text-[13px] text-app-textMuted font-medium">Audio</span>
            <span v-if="attachment.size" class="text-[10px] font-mono text-app-textMuted ml-auto flex-shrink-0">{{ formatFileSize(attachment.size) }}</span>
          </div>
        </div>

        <!-- GENERIC FILE -->
        <a
          v-else
          :href="attachment.url"
          target="_blank"
          class="flex items-center gap-3 px-4 py-3 rounded-custom bg-app-elevated hairline-t hairline-r hairline-b hairline-l hover:bg-white/[0.04] transition-all duration-200 max-w-[360px] cursor-pointer group"
        >
          <div class="w-10 h-10 rounded-custom bg-app-accent/15 flex items-center justify-center flex-shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-app-accentText" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-[13px] text-app-accentText font-medium truncate group-hover:underline">{{ attachment.name ? decodeHtmlEntities(attachment.name) : 'Archivo' }}</p>
            <p v-if="attachment.size" class="text-[11px] font-mono text-app-textMuted mt-0.5">{{ formatFileSize(attachment.size) }}</p>
          </div>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-app-textMuted group-hover:text-app-textSecondary flex-shrink-0 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        </a>

      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { MessageAttachment } from '../stores/chat';
import { decodeHtmlEntities } from '../composables/decodeHtmlEntities';

defineProps<{
  content: string;
  attachments?: MessageAttachment[];
}>();

// ========= Helpers =========
const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

const imageDims = (attachment: MessageAttachment): string => {
  const parts: string[] = [];
  if (attachment.width && attachment.height) parts.push(`${attachment.width} × ${attachment.height}`);
  if (attachment.size) parts.push(formatFileSize(attachment.size));
  return parts.join(' · ');
};

const openLightbox = (url: string) => {
  window.open(url, '_blank');
};
</script>

<style scoped>
.message-content-wrapper img {
  display: block;
}

.message-content-wrapper video {
  display: block;
}
</style>
