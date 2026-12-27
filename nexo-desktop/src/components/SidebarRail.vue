<template>
  <nav
    class="w-[64px] min-w-[64px] max-w-[64px] h-full bg-app-window flex flex-col items-center gap-2 py-3 overflow-y-auto overflow-x-hidden z-20"
    aria-label="Contextos"
  >
    <!-- Home: amigos, solicitudes y mensajes directos -->
    <button
      type="button"
      class="rail-tile"
      :class="{ 'rail-tile--on': isHome }"
      :aria-current="isHome ? 'true' : undefined"
      title="Inicio"
      @click="emit('select-home')"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l9-8 9 8v7a2 2 0 01-2 2h-4v-6H9v6H5a2 2 0 01-2-2v-7z" />
      </svg>
      <span v-if="hasUnreadDMs" class="rail-dot" aria-hidden="true" />
    </button>

    <!-- Una comunidad por tile: el riel es el selector, el panel es el contexto -->
    <button
      v-for="community in communities"
      :key="community.id"
      type="button"
      class="rail-tile"
      :class="{ 'rail-tile--on': community.id === activeCommunityId }"
      :aria-current="community.id === activeCommunityId ? 'true' : undefined"
      :title="community.name"
      @click="emit('select-community', community.id)"
      @pointerenter="prefetchCommunity(community.id)"
      @pointerleave="cancelPrefetch"
    >
      <img
        v-if="community.iconUrl"
        :src="community.iconUrl"
        :alt="community.name"
        class="w-9 h-9 rounded-custom object-cover"
      />
      <span
        v-else
        class="w-9 h-9 rounded-custom bg-white/[0.06] flex items-center justify-center font-mono text-[12px] font-medium text-app-textSecondary"
      >
        {{ initials(community.name) }}
      </span>
      <span v-if="communityStore.getCommunityUnread(community.id) > 0" class="rail-dot" aria-hidden="true" />
    </button>

    <button
      type="button"
      class="rail-tile rail-tile--ghost"
      title="Crear una comunidad o unirse con invitación"
      @click="emit('create')"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
      </svg>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useCommunityStore } from '../stores/community';
import { useChatStore } from '../stores/chat';
import { prefetchCommunity, cancelPrefetch } from '../composables/prefetch';

// The rail is the context selector: Home on top, then one tile per community.
// It reads the stores directly so the active state can never drift from what
// the content column is showing.
const emit = defineEmits<{
  (e: 'select-home'): void;
  (e: 'select-community', communityId: string): void;
  (e: 'create'): void;
}>();

const communityStore = useCommunityStore();
const chatStore = useChatStore();

const communities = computed(() => communityStore.communities);
const activeCommunityId = computed(() => communityStore.activeCommunityId);
const isHome = computed(() => !communityStore.activeCommunityId);

const hasUnreadDMs = computed(() =>
  chatStore.conversations.some(conversation => chatStore.getUnreadCount(conversation.friend.id) > 0)
);

const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
</script>

<style scoped>
/* A tile is 44px inside a 64px rail, so the active tick can live on the rail's
   own edge instead of a floating pill. */
.rail-tile {
  @apply relative w-11 h-11 shrink-0 flex items-center justify-center rounded-custom text-app-textSecondary;
  transition: background-color 150ms cubic-bezier(0.16, 1, 0.3, 1),
    color 150ms cubic-bezier(0.16, 1, 0.3, 1);
}

.rail-tile:hover {
  @apply bg-white/[0.05] text-app-textPrimary;
}

.rail-tile:focus-visible {
  @apply outline-none ring-2 ring-app-accent/60;
}

.rail-tile--on {
  @apply bg-app-accent/15 text-app-textPrimary;
}

/* The copper tick is Nexo's mark for "you are here" — bound to the rail edge,
   never a floating indicator someone has to hunt for. */
.rail-tile--on::before {
  content: '';
  position: absolute;
  left: -10px;
  top: 12px;
  bottom: 12px;
  width: 2px;
  border-radius: 9999px;
  @apply bg-app-accent;
}

.rail-tile--ghost {
  @apply text-app-textMuted;
}

.rail-dot {
  position: absolute;
  right: 7px;
  bottom: 7px;
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  @apply bg-app-accent;
  box-shadow: 0 0 0 2px #0d0b0a;
}

@media (prefers-reduced-motion: reduce) {
  .rail-tile {
    transition-duration: 0.001ms !important;
  }
}
</style>
