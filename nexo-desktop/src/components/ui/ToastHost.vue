<template>
  <Teleport to="body">
    <div
      ref="host"
      popover="manual"
      class="toast-host fixed bottom-4 right-4 flex flex-col gap-2 w-[340px] max-w-[90vw]"
      aria-live="polite"
      role="status"
    >
      <TransitionGroup name="toast-fade">
        <button
          v-for="t in toastState.toasts"
          :key="t.id"
          type="button"
          @click="dismissToast(t.id)"
          class="text-left px-4 py-3 rounded-custom border text-[13px] font-medium text-app-textPrimary transition-colors"
          :class="toastClass(t.type)"
        >
          {{ t.message }}
        </button>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { dismissToast, toastState, type ToastType } from '../../composables/useToast';

// Modals are native <dialog>s living in the top layer, which paints above any
// z-index. A manual popover also enters the top layer, and re-showing it on
// every new toast moves it above whichever dialog opened last.
const host = ref<HTMLElement | null>(null);
watch(() => toastState.toasts.length, (n) => {
  const el = host.value;
  if (!el) return;
  if (el.matches(':popover-open')) el.hidePopover();
  if (n > 0) el.showPopover();
});

const toastClass = (type: ToastType): string => {
  switch (type) {
    case 'success':
      return 'bg-app-elevated border-emerald-500/40 hover:bg-white/[0.04]';
    case 'error':
      return 'bg-app-elevated border-red-500/40 hover:bg-white/[0.04]';
    default:
      return 'bg-app-elevated border-white/[0.08] hover:bg-white/[0.04]';
  }
};
</script>

<style scoped>
/* Reset the UA popover box so it behaves like the old fixed container. */
.toast-host {
  inset: auto 1rem 1rem auto;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  overflow: visible;
}
.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
