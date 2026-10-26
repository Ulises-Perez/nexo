<template>
  <header class="h-[52px] min-h-[52px] bg-app-window hairline-b flex items-center justify-between px-4 z-30">
    <!-- Wordmark -->
    <div class="flex items-center gap-2.5">
      <div class="w-6 h-6 rounded-custom bg-app-accent flex items-center justify-center shrink-0">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-white" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
        </svg>
      </div>
      <div class="flex items-baseline gap-1.5">
        <span class="font-medium text-[14px] tracking-tight text-white">Nexo</span>
        <span v-if="appVersion" class="text-[10px] uppercase font-mono tracking-wider text-app-textMuted px-1.5 py-0.5 rounded bg-white/5 hairline-t hairline-r hairline-b hairline-l">v{{ appVersion }}</span>
      </div>
    </div>

    <!-- Quick switcher trigger -->
    <div class="flex-1 max-w-[440px] mx-6">
      <button
        type="button"
        class="w-full h-8 px-3 rounded-custom bg-white/[0.04] hover:bg-white/[0.07] flex items-center justify-between text-app-textSecondary text-[12.5px] transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        @click="$emit('open-quick-switcher')"
      >
        <span class="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-app-textMuted" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" stroke-linecap="round" />
          </svg>
          <span class="text-app-textMuted">Buscar o saltar a…</span>
        </span>
        <kbd class="font-mono text-[10px] text-app-textMuted bg-white/5 px-1.5 py-0.5 rounded hairline-t hairline-r hairline-b hairline-l">{{ shortcutHint }}</kbd>
      </button>
    </div>

    <!-- Actions -->
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="flex items-center gap-2 pl-1 py-1 pr-2 rounded-custom hover:bg-white/[0.04] transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        @click="$emit('open-user-panel')"
      >
        <div class="relative">
          <UserAvatar
            :username="authStore.user?.username || ''"
            :avatarUrl="authStore.user?.avatarUrl"
            :status="authStore.user?.status || 'offline'"
            size="sm"
            :showStatus="false"
          />
          <span
            class="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full ring-2 ring-app-window"
            :class="authStore.user?.status === 'online' ? 'bg-emerald-500' : 'bg-app-textMuted'"
          />
        </div>
        <div class="flex flex-col text-left">
          <span class="text-[12px] font-medium text-white leading-tight">{{ authStore.user?.username }}</span>
          <span class="text-[10px] font-mono leading-none" :class="authStore.user?.status === 'online' ? 'text-emerald-400/90' : 'text-app-textMuted'">
            {{ authStore.user?.status === 'online' ? 'En línea' : 'Desconectado' }}
          </span>
        </div>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useAuthStore } from '../stores/auth';
import UserAvatar from './UserAvatar.vue';
import { version as appVersion } from '../../package.json';

defineEmits<{
  (e: 'open-quick-switcher'): void;
  (e: 'open-user-panel'): void;
}>();

const authStore = useAuthStore();

// macOS shows the command glyph, everything else (Windows/Linux) shows Ctrl.
const shortcutHint = computed(() => (navigator.platform.toLowerCase().includes('mac') ? '⌘K' : 'Ctrl+K'));
</script>
