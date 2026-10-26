<template>
  <div
    :id="id"
    role="option"
    :aria-selected="highlighted"
    :aria-current="active ? 'true' : undefined"
    tabindex="0"
    class="group/community-row flex items-center justify-between gap-2 px-2 py-1.5 rounded-custom cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60 focus-visible:outline-none min-w-0"
    :class="active
      ? 'text-white'
      : highlighted
        ? 'bg-white/[0.04] text-white'
        : 'text-app-textSecondary hover:bg-white/[0.03] hover:text-white'"
    @click="$emit('select')"
    @mousemove="$emit('hover')"
    @keydown="onKeydown"
  >
    <span class="flex items-center gap-2.5 min-w-0 flex-1">
      <!-- Avatar/community icon (image or presence-aware UserAvatar) -->
      <UserAvatar
        v-if="glyph === 'avatar' && showStatus"
        :username="label"
        :avatarUrl="avatarUrl"
        :status="status || 'offline'"
        size="xxs"
        :showStatus="true"
      />
      <img v-else-if="glyph === 'avatar' && avatarUrl" :src="avatarUrl" :alt="label" class="w-6 h-6 rounded-md object-cover shrink-0" />
      <span
        v-else-if="glyph === 'avatar' || glyph === 'initials'"
        class="w-6 h-6 rounded-md bg-white/[0.06] border border-white/10 flex items-center justify-center font-mono text-[11px] font-medium text-app-textSecondary shrink-0"
      >
        {{ initials }}
      </span>
      <span v-else-if="glyph === 'hash'" class="w-6 flex items-center justify-center font-mono text-[14px] text-app-textMuted shrink-0">#</span>
      <svg v-else-if="glyph === 'speaker'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-app-textMuted shrink-0 mx-1" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
      </svg>

      <span class="text-[12.5px] truncate min-w-0 flex-1">{{ label }}</span>
      <span v-if="sublabel" class="text-[10px] font-mono uppercase tracking-wider text-app-textMuted shrink-0 truncate max-w-[72px]">{{ sublabel }}</span>
    </span>

    <div class="flex items-center gap-1 shrink-0">
      <svg v-if="active && showActiveCheck" xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-app-accentText" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
        <polyline points="20 6 9 17 4 12" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span v-else-if="!active && unread > 0" class="text-[10px] font-mono font-medium text-app-accentText shrink-0">
        {{ unread > 99 ? '99+' : unread }}
      </span>

      <div
        v-if="$slots.trailing"
        class="flex items-center shrink-0"
        @click.stop
        @keydown.enter.stop
        @keydown.space.stop
      >
        <slot name="trailing" />
      </div>

      <button
        v-if="pinnable"
        type="button"
        class="opacity-0 group-hover/community-row:opacity-100 p-0.5 rounded hover:bg-white/10 text-app-textMuted hover:text-white transition-opacity focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-app-accent/60"
        :title="pinned ? 'Desfijar comunidad' : 'Fijar comunidad'"
        @click.stop="$emit('toggle-pin')"
        @keydown.stop
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" :fill="pinned ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <kbd v-if="shortcutHint" class="text-[9.5px] font-mono text-app-textMuted bg-white/5 border border-white/10 px-1 py-0.2 rounded">{{ shortcutHint }}</kbd>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import UserAvatar from './UserAvatar.vue';

// Shared row idiom for both switcher popovers (community switcher, quick
// switcher): an optional leading glyph (community/DM avatar, initials, `#`
// for a text channel, a speaker for a voice channel), a label, and trailing
// active-check / unread pill / pin toggle / kbd hint.
const props = withDefaults(
  defineProps<{
    id: string;
    label: string;
    sublabel?: string;
    active: boolean;
    highlighted: boolean;
    glyph: 'avatar' | 'initials' | 'hash' | 'speaker';
    avatarUrl?: string | null;
    status?: string;
    showStatus?: boolean;
    unread?: number;
    pinned?: boolean;
    pinnable?: boolean;
    shortcutHint?: string;
    showActiveCheck?: boolean;
  }>(),
  { unread: 0, pinned: false, pinnable: false, showStatus: false, showActiveCheck: true }
);

defineSlots<{
  trailing?(): unknown;
}>();

const emit = defineEmits<{
  (e: 'select'): void;
  (e: 'toggle-pin'): void;
  (e: 'hover'): void;
}>();

const initials = computed(() =>
  props.label.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
);

const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  emit('select');
};
</script>
