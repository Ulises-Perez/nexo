<template>
  <aside class="w-[272px] min-w-[272px] max-w-[272px] h-full bg-app-sidebar flex flex-col overflow-hidden z-10">
    <!-- The panel follows the rail: Home (amigos, solicitudes, DMs) or the
         active community (its channels). Dashboard decides which one. -->
    <div class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2 py-3 space-y-1">
      <slot />
    </div>

    <!-- Voice status bar -->
    <div v-if="voiceStore.connectedChannelId" class="p-2.5 bg-black/40 shrink-0">
      <div class="flex items-center justify-between px-2.5 py-2 rounded-custom bg-white/[0.03]">
        <div class="flex items-center gap-2 min-w-0">
          <div class="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-emerald-400/20" />
          <div class="flex flex-col min-w-0">
            <span class="text-[11px] font-medium text-white leading-tight">Voz conectada</span>
            <span class="text-[10px] text-app-textMuted truncate">{{ voiceLocation }}</span>
          </div>
        </div>
        <div class="flex items-center gap-1 text-app-textSecondary">
          <button
            type="button"
            class="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
            :class="{ 'text-red-400': voiceStore.isMuted }"
            :title="voiceStore.isMuted ? 'Activar micrófono' : 'Silenciar micrófono'"
            @click="voiceStore.toggleMute()"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path v-if="!voiceStore.isMuted" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" stroke-linecap="round" stroke-linejoin="round" />
              <path v-else d="M5.586 5.586A2 2 0 005 7v4a7 7 0 0011.95 4.95M15 9.34V5a3 3 0 00-5.94-.6M12 18v4m0 0H8m4 0h4M3 3l18 18" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            class="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
            :class="{ 'text-red-400': voiceStore.isDeafened }"
            :title="voiceStore.isDeafened ? 'Activar sonido' : 'Ensordecer'"
            @click="voiceStore.toggleDeafen()"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M3 18v-6a9 9 0 0118 0v6" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <ScreenShareButton
            class="p-1.5 rounded"
            idle-class="hover:bg-white/10 hover:text-white"
            icon-class="w-3.5 h-3.5"
          />
          <button
            type="button"
            class="p-1.5 rounded hover:bg-red-500/20 hover:text-red-400 transition-colors text-app-textMuted focus-visible:ring-2 focus-visible:ring-app-accent/60"
            title="Desconectar"
            @click="voiceStore.leaveVoice()"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M16 8l4 4m0 0l-4 4m4-4H8m8 0H4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useVoiceStore } from '../stores/voice';
import { useCommunityStore } from '../stores/community';
import ScreenShareButton from './ScreenShareButton.vue';

// Kept for the parent's import: the sidebar no longer owns the view state
// (the rail does), but Dashboard still types its legacy ref with it.
export type SidebarTab = 'home' | 'communities';

defineSlots<{
  default(): unknown;
}>();

const voiceStore = useVoiceStore();
const communityStore = useCommunityStore();

const voiceLocation = computed(() => {
  const channelId = voiceStore.connectedChannelId;
  if (!channelId) return '';
  const match = communityStore.communities
    .flatMap(community => community.categories.flatMap(c => c.channels).map(channel => ({ channel, community })))
    .find(m => m.channel.id === channelId);
  return match ? `${match.channel.name} / ${match.community.name}` : '';
});
</script>
