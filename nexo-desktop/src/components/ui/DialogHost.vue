<template>
  <BaseModal
    :show="!!currentDialog"
    width="420px"
    :close-on-backdrop="currentDialog?.kind !== 'alert'"
    @close="onCancel"
  >
    <template v-if="currentDialog" #header="{ titleId }">
      <div class="p-6 pb-2">
        <h2 :id="titleId" class="text-lg font-bold text-gray-100">
          {{ currentDialog.title ?? defaultTitle }}
        </h2>
      </div>
    </template>

    <div v-if="currentDialog" class="px-6 pb-2">
      <p class="text-[14px] text-gray-300 whitespace-pre-wrap break-words">{{ currentDialog.message }}</p>

      <input
        v-if="currentDialog.kind === 'prompt'"
        v-model="currentDialog.inputValue"
        type="text"
        autofocus
        :placeholder="currentDialog.placeholder"
        @keydown.enter="onConfirm"
        class="mt-3 w-full bg-[#1E1F22] text-gray-200 rounded p-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />
    </div>

    <template v-if="currentDialog" #footer>
      <footer class="bg-[#2B2D31] px-6 py-4 mt-2 flex justify-end items-center gap-2 rounded-b-xl border-t border-[#1E1F22]">
        <button
          v-if="currentDialog.kind !== 'alert'"
          type="button"
          @click="onCancel"
          class="text-gray-300 hover:text-white px-4 py-2 font-medium transition-colors"
        >
          {{ currentDialog.cancelText }}
        </button>
        <button
          type="button"
          autofocus
          @click="onConfirm"
          class="px-5 py-2 rounded font-medium transition-colors"
          :class="
            currentDialog.danger
              ? 'bg-red-500/10 border border-red-500/40 text-red-400 hover:bg-red-500 hover:text-white'
              : 'bg-indigo-500 hover:bg-indigo-600 text-white'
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
