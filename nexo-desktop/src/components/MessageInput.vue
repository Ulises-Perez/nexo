<template>
  <div class="px-4 pt-1 pb-4 bg-gradient-to-t from-app-surface via-app-surface to-transparent">
    <!-- Upload zone (visible when files selected) -->
    <div
      v-if="pendingAttachments.length > 0"
      class="menu-appear mb-2 bg-app-elevated rounded-custom p-3 hairline-t hairline-r hairline-b hairline-l"
      @dragover.prevent
      @drop.prevent="handleDrop"
    >
      <!-- Preview area -->
      <div class="flex gap-3 overflow-x-auto pb-1">
        <div
          v-for="attachment in pendingAttachments"
          :key="attachment.id"
          class="attachment-preview relative group flex-shrink-0"
        >
          <div class="relative">
            <img
              v-if="attachment.type === 'image' && attachment.status !== 'uploading'"
              :src="attachment.previewUrl"
              class="w-[88px] h-[88px] object-cover rounded-custom"
            />
            <video
              v-else-if="attachment.type === 'video' && attachment.status !== 'uploading'"
              :src="attachment.previewUrl"
              class="w-[88px] h-[88px] object-cover rounded-custom"
              muted
            />
            <div v-else class="w-[88px] h-[88px] bg-black/30 rounded-custom flex items-center justify-center text-app-textMuted">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path v-if="attachment.type === 'audio'" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 19V6l12-3v13M9 19a3 3 0 11-6 0 3 3 0 016 0zm12-3a3 3 0 11-6 0 3 3 0 016 0z" />
                <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>

            <div v-if="attachment.type === 'video' && attachment.status !== 'uploading'" class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div class="w-8 h-8 bg-black/50 rounded-full flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-white translate-x-px" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
            </div>

            <button
              type="button"
              :aria-label="`Quitar ${attachment.file.name}`"
              @click.stop="$emit('remove-attachment', attachment.id)"
              class="absolute top-1 right-1 w-6 h-6 bg-black/70 rounded-full text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-app-accent/60"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p class="text-[11px] text-app-textMuted truncate max-w-[88px] mt-1">{{ attachment.file.name }}</p>

          <!-- Progress for uploading -->
          <div
            v-if="attachment.status === 'uploading'"
            class="absolute inset-0 bg-black/70 flex items-center justify-center rounded-custom"
          >
            <div class="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>

          <!-- Upload status label: shows exactly where an attachment is stuck -->
          <p
            class="text-[10px] font-mono text-center mt-0.5 max-w-[88px] truncate"
            :class="{
              'text-app-accentText': attachment.status === 'pending' || attachment.status === 'uploading',
              'text-red-400': attachment.status === 'error',
              'text-emerald-400': attachment.status === 'completed'
            }"
          >
            <template v-if="attachment.status === 'pending'">Preparando…</template>
            <template v-else-if="attachment.status === 'uploading'">Subiendo…</template>
            <template v-else-if="attachment.status === 'error'">{{ attachment.error || 'Error al subir' }}</template>
            <template v-else>Listo</template>
          </p>
        </div>
      </div>
    </div>

    <!-- Hidden file input -->
    <input type="file" ref="fileInput" multiple @change="handleFileSelect" class="hidden" />

    <p v-if="tooLong" id="composer-error" role="alert" class="text-[11px] text-red-400 mb-1">
      El mensaje supera los {{ MAX_MESSAGE_LENGTH }} caracteres (tiene {{ contentLength }}). Acórtalo para enviarlo.
    </p>

    <!-- Composer: one well, one row, no internal rules. Actions sit inline; the
         textarea grows with the text up to six lines before it scrolls. -->
    <form
      @submit.prevent="handleSubmit"
      class="flex items-end gap-1.5 bg-app-sidebar rounded-custom p-1.5 hairline-t hairline-r hairline-b hairline-l transition-shadow duration-150 focus-within:ring-2 focus-within:ring-app-accent/50"
    >
      <button
        type="button"
        class="composer-action"
        title="Adjuntar archivo"
        aria-label="Adjuntar archivo"
        @click="openFilePicker"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
        </svg>
      </button>

      <textarea
        ref="composerRef"
        v-model="localMessage"
        rows="1"
        :disabled="!isInputEnabled"
        :placeholder="placeholder"
        :aria-label="placeholder"
        :aria-invalid="tooLong"
        :aria-describedby="tooLong ? 'composer-error' : undefined"
        class="flex-1 min-w-0 bg-transparent text-[13px] leading-6 text-white placeholder:text-app-textMuted focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed resize-none py-1.5 max-h-40"
        @input="onInput"
        @keydown.enter.exact.prevent="handleSubmit"
      ></textarea>

      <button
        type="submit"
        :disabled="!canSend"
        class="composer-send"
        :class="canSend ? 'bg-app-accent text-white hover:bg-app-accentHover' : 'bg-white/[0.04] text-app-textMuted'"
        title="Enviar mensaje"
        aria-label="Enviar mensaje"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import type { PendingAttachment } from '../stores/chat/types';
import { MAX_MESSAGE_LENGTH } from '../composables/messageFormat';

const props = defineProps<{
  isInputEnabled: boolean;
  placeholder: string;
  pendingAttachments: PendingAttachment[];
}>();

const emit = defineEmits<{
  (e: 'send', content: string, attachments: any[]): void;
  (e: 'upload', file: File): Promise<void>;
  (e: 'remove-attachment', id: string): void;
  (e: 'clear-completed'): void;
  (e: 'typing'): void;
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const composerRef = ref<HTMLTextAreaElement | null>(null);
const localMessage = ref('');

const contentLength = computed(() => localMessage.value.trim().length);
const tooLong = computed(() => contentLength.value > MAX_MESSAGE_LENGTH);

const canSend = computed(() => {
  const hasContent = localMessage.value.trim().length > 0;
  const hasCompletedAttachments = props.pendingAttachments.some(a => a.status === 'completed');
  const hasAttachmentsInFlight = props.pendingAttachments.some(a => a.status === 'pending' || a.status === 'uploading');
  if (hasAttachmentsInFlight || tooLong.value) return false;
  return (hasContent || hasCompletedAttachments) && props.isInputEnabled;
});

// Grow with the text up to ~6 lines (160px), then scroll. This is the one place
// where an element is expected to move as you type, so it is the one place a
// size change is the feedback.
const resizeComposer = () => {
  const el = composerRef.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
};

const onInput = () => {
  resizeComposer();
  emit('typing');
};

const handleSubmit = () => {
  const content = localMessage.value.trim();
  // Attachments upload automatically on select/drop (handleFileSelect,
  // handleDrop). While one is still 'pending' or 'uploading', canSend keeps
  // the submit button disabled, so this only needs to gather what's ready.
  const hasCompleted = props.pendingAttachments.some(a => a.status === 'completed');

  // Si es demasiado largo se queda en el cuadro, con el aviso visible.
  if ((!content && !hasCompleted) || tooLong.value) {
    return;
  }

  // Get all completed attachments
  const attachments = props.pendingAttachments
    .filter(a => a.status === 'completed')
    .map(a => ({
      objectKey: a.objectKey!,
      cdnUrl: a.cdnUrl!,
      name: a.file.name,
      size: a.file.size,
      mimeType: a.file.type,
      type: a.type
    }));

  emit('send', content, attachments);
  emit('clear-completed');
  localMessage.value = '';
  nextTick(resizeComposer);
};

const openFilePicker = () => {
  fileInput.value?.click();
};

async function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement;
  if (input.files) {
    for (const file of Array.from(input.files)) {
      await emit('upload', file);
    }
    input.value = '';
  }
}

async function handleDrop(event: DragEvent) {
  if (event.dataTransfer?.files) {
    for (const file of Array.from(event.dataTransfer.files)) {
      await emit('upload', file);
    }
  }
}
</script>

<style scoped>
/* Inline composer controls: same radius as the well, tone-only hover, and a
   press (not a hover) as the only physical feedback. */
.composer-action {
  @apply shrink-0 w-8 h-8 flex items-center justify-center rounded-custom text-app-textMuted hover:text-app-textPrimary hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60;
}

.composer-send {
  @apply shrink-0 w-8 h-8 flex items-center justify-center rounded-custom transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60 disabled:cursor-not-allowed;
}

@media (prefers-reduced-motion: reduce) {
  .composer-send:active {
    transform: none;
  }
}
</style>
