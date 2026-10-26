<template>
  <div class="p-2 space-y-0.5">
    <button
      type="button"
      class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
      :class="isActive('friends') ? 'bg-white/[0.04] text-white' : 'text-app-textSecondary hover:bg-white/[0.03] hover:text-white'"
      @click="emit('select-view', 'friends')"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
      <span class="text-[13px] font-medium flex-1 text-left">Amigos</span>
    </button>

    <button
      type="button"
      class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
      :class="isActive('requests') ? 'bg-white/[0.04] text-white' : 'text-app-textSecondary hover:bg-white/[0.03] hover:text-white'"
      @click="emit('select-view', 'requests')"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
      </svg>
      <span class="text-[13px] font-medium flex-1 text-left">Solicitudes</span>
      <span v-if="pendingCount > 0" class="text-[10px] font-mono font-medium text-app-accentText">{{ pendingCount }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useFriendsStore } from '../stores/friends';
import { useChatStore } from '../stores/chat';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const friendsStore = useFriendsStore();
const chatStore = useChatStore();

// Switching view also has to clear whatever community/DM is active so the
// content column actually shows Home — the parent owns that cleanup.
const emit = defineEmits<{
  (e: 'select-view', view: 'friends' | 'requests'): void;
}>();

const pendingCount = computed(() => friendsStore.pendingRequests.length);
const isActive = (view: 'friends' | 'requests') => chatStore.homeView === view;

onMounted(async () => {
    // Don't fetch if user is not authenticated (e.g., during logout)
    if (!authStore.token) return;

    // Single loader for friends + pending requests (deduped in the store).
    await friendsStore.ensureLoaded();
});
</script>
