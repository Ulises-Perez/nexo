<template>
  <section class="min-w-0">
    <div class="flex items-center gap-1 px-1 py-1">
      <button
        type="button"
        class="flex items-center gap-1.5 min-w-0 flex-1 rounded-custom px-1 py-0.5 text-left text-[11px] font-semibold uppercase tracking-widest text-app-textSecondary hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
        :aria-expanded="open"
        @click="open = !open"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-3 h-3 shrink-0 text-app-textMuted transition-transform duration-150 ease-out"
          :class="open ? 'rotate-90' : ''"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
        <span class="truncate">{{ title }}</span>
      </button>
      <slot name="actions" />
    </div>

    <div v-show="open" class="min-w-0">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';

// A collapsible group header for the sidebar column: one label, one chevron,
// and a slot for the section's own actions (add, settings). The body stays
// mounted so collapsing never reloads a store-backed list.
const props = withDefaults(
  defineProps<{
    title: string;
    defaultOpen?: boolean;
  }>(),
  { defaultOpen: true }
);

defineSlots<{
  default(): unknown;
  actions?(): unknown;
}>();

const open = ref(props.defaultOpen);
</script>
