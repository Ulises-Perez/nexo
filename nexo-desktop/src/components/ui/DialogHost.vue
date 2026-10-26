<template>
  <BaseModal
    :show="!!currentDialog"
    width="420px"
    :close-on-backdrop="currentDialog?.kind !== 'alert'"
    @close="onCancel"
  >
    <template v-if="currentDialog" #header="{ titleId }">
      <div class="p-6 pb-2">
        <h2 :id="titleId" class="text-[16px] font-semibold text-app-textPrimary">
          {{ currentDialog.title ?? defaultTitle }}
        </h2>
      </div>
    </template>

    <div v-if="currentDialog" class="px-6 pb-2">
      <p class="text-[14px] text-app-textSecondary whitespace-pre-wrap break-words">{{ currentDialog.message }}</p>

      <input
        v-if="currentDialog.kind === 'prompt'"
        v-model="currentDialog.inputValue"
        type="text"
        autofocus
        :placeholder="currentDialog.placeholder"
        @keydown.enter="onConfirm"
        class="mt-3 w-full h-9 bg-app-sidebar hairline-t hairline-r hairline-b hairline-l text-app-textPrimary rounded-custom px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
      />
    </div>

    <template v-if="currentDialog" #footer>
      <footer class="bg-black/20 hairline-t px-6 py-4 mt-2 flex justify-end items-center gap-2 rounded-b-custom">
        <button
          v-if="currentDialog.kind !== 'alert'"
          type="button"
          @click="onCancel"
          class="text-app-textSecondary hover:text-white px-4 py-2 font-medium transition-colors"
        >
          {{ currentDialog.cancelText }}
        </button>
        <button
          type="button"
          autofocus
          @click="onConfirm"
          class="px-5 py-2 rounded-custom font-medium transition-colors"
          :class="
            currentDialog.danger
              ? 'bg-red-500/10 border border-red-500/40 text-red-400 hover:bg-red-500/20'
              : 'bg-app-accent hover:bg-app-accentHover text-white'
          "
        >
          {{ currentDialog.confirmText }}
        </button>
      </footer>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import BaseModal from './BaseModal.vue';
import { cancelCurrentDialog, confirmCurrentDialog, currentDialog } from '../../composables/useDialog';

const defaultTitle = 'Nexo';

const onConfirm = () => {
  if (!currentDialog.value) return;
  confirmCurrentDialog(currentDialog.value.kind === 'prompt' ? currentDialog.value.inputValue : undefined);
};

const onCancel = () => {
  cancelCurrentDialog();
};
</script>
