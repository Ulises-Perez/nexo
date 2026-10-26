<template>
  <dialog
    ref="dialogRef"
    class="m-0 w-screen h-screen max-w-none max-h-none p-0 border-0 bg-transparent hidden open:flex justify-center"
    :class="[backdropClass, placement === 'top' ? 'items-start' : 'items-center']"
    :aria-labelledby="titleId"
    @cancel.prevent="close"
    @click="onDialogClick"
  >
    <div
      class="overflow-hidden animate-fade-in-up"
      :class="panelClass"
      :style="{ width, marginTop: placement === 'top' ? '15vh' : undefined }"
    >
      <template v-if="$slots.header">
        <slot name="header" :titleId="titleId" :close="close" />
      </template>
      <template v-else-if="title">
        <div class="flex items-center justify-between gap-4 p-6 pb-2">
          <div class="min-w-0">
            <h2 :id="titleId" class="text-[16px] font-semibold text-app-textPrimary">{{ title }}</h2>
            <p v-if="subtitle" class="text-app-textSecondary text-[13px] mt-1">{{ subtitle }}</p>
          </div>
          <button
            type="button"
            @click="close"
            aria-label="Cerrar"
            class="w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-full bg-black/20 hover:bg-black/40 text-app-textSecondary transition-colors"
          >
            <IconClose class="h-4 w-4" />
          </button>
        </div>
      </template>

      <slot />

      <slot name="footer" />
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { ref, useId, watch } from 'vue';
import IconClose from './IconClose.vue';

const props = withDefaults(
  defineProps<{
    show: boolean;
    title?: string;
    subtitle?: string;
    width?: string;
    closeOnBackdrop?: boolean;
    // Escape hatches for modals whose panel/backdrop don't match the default
    // dark-panel look (e.g. UserProfileModal's own colors, or the
    // two-column settings modals that need `flex` instead of block stacking).
    panelClass?: string;
    // Tailwind's `backdrop:` variant targets the native <dialog>'s own
    // ::backdrop pseudo-element.
    backdropClass?: string;
    // 'top' anchors the panel near the top of the viewport (~15vh) instead of
    // vertically centering it — used by QuickSwitcher's command-palette feel.
    placement?: 'center' | 'top';
  }>(),
  {
    title: undefined,
    subtitle: undefined,
    width: '440px',
    closeOnBackdrop: true,
    panelClass: 'bg-app-elevated rounded-custom hairline-t hairline-r hairline-b hairline-l',
    backdropClass: 'backdrop:bg-black/60 backdrop:backdrop-blur-[2px]',
    placement: 'center',
  }
);

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const titleId = `base-modal-title-${useId()}`;
const dialogRef = ref<HTMLDialogElement | null>(null);

const close = () => emit('close');

// The dialog's own box fills the viewport (see the transparent/full-size
// classes above), so it IS the backdrop hit area: a click lands here only
// when it didn't land on the panel or one of its descendants.
// `hidden open:flex` matters: an unconditional author `display: flex` would
// override the UA `dialog:not([open]) { display: none }` and paint every
// closed modal over the page.
const onDialogClick = (e: MouseEvent) => {
  if (props.closeOnBackdrop && e.target === e.currentTarget) close();
};

// Native <dialog> gives Escape handling (via `cancel`), focus trap/restore
// and top-layer stacking for free — just mirror `show` onto showModal()/close().
watch(
  () => props.show,
  (isShown) => {
    const el = dialogRef.value;
    if (!el) return;
    if (isShown && !el.open) el.showModal();
    else if (!isShown && el.open) el.close();
  },
  { immediate: true, flush: 'post' }
);
</script>
