<template>
  <div class="flex-1 flex flex-col min-h-0">
    <!-- Participants -->
    <div class="flex-1 overflow-y-auto p-6">
      <div v-if="participants.length === 0" class="h-full flex flex-col items-center justify-center text-center">
        <p class="text-[13px] text-app-textMuted">Sos el único en este canal por ahora.</p>
      </div>
      <div v-else class="grid gap-3" style="grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));">
        <div
          v-for="p in participants"
          :key="p.socketId"
          class="flex flex-col items-center gap-2 p-4 rounded-custom bg-white/[0.03] hairline-t hairline-r hairline-b hairline-l"
        >
          <div
            class="rounded-full ring-2 transition-all duration-150"
            :class="voiceStore.isSpeaking(p.socketId) ? 'ring-emerald-400' : 'ring-transparent'"
          >
            <UserAvatar :username="p.username" :avatarUrl="p.avatarUrl" size="lg" :showStatus="false" />
          </div>
          <span
            class="text-[12.5px] truncate max-w-full"
            :class="voiceStore.isLocallyMuted(p.userId) ? 'text-app-textMuted' : 'text-white'"
          >{{ p.username }}</span>
          <div class="flex items-center gap-2 text-app-textMuted h-3.5">
            <svg v-if="p.muted" xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 5.586A2 2 0 005 7v4a7 7 0 0011.95 4.95M15 9.34V5a3 3 0 00-5.94-.6M12 18v4m0 0H8m4 0h4M3 3l18 18" />
            </svg>
            <button
              v-if="p.sharing && p.socketId !== voiceStore.ownSocketId()"
              type="button"
              class="text-emerald-400 hover:text-emerald-300 transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60 rounded"
              :title="sharingTooltip(p)"
              @click="watchParticipant(p)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Controls -->
    <div
      v-if="voiceStore.connectedChannelId || voiceStore.isConnecting || voiceStore.isReconnecting"
      class="p-3 hairline-t flex items-center justify-center gap-2"
    >
      <span
        class="text-[11px] font-mono mr-1"
        :class="voiceStore.isReconnecting ? 'text-red-400' : voiceStore.isConnecting ? 'text-amber-400' : 'text-emerald-400'"
      >
        {{ voiceStore.isReconnecting ? 'Reconectando…' : voiceStore.isConnecting ? 'Conectando…' : 'Conectado' }}
      </span>

      <button
        type="button"
        class="p-2 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        :class="voiceStore.isMuted ? 'text-red-400 bg-red-500/10' : 'text-app-textSecondary hover:text-white hover:bg-white/[0.06]'"
        :title="voiceStore.isMuted ? 'Activar micrófono' : 'Silenciar micrófono'"
        @click="voiceStore.toggleMute()"
      >
        <svg v-if="!voiceStore.isMuted" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
        <svg v-else xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 5.586A2 2 0 005 7v4a7 7 0 0011.95 4.95M15 9.34V5a3 3 0 00-5.94-.6M12 18v4m0 0H8m4 0h4M3 3l18 18" />
        </svg>
      </button>

      <button
        type="button"
        class="p-2 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        :class="voiceStore.isDeafened ? 'text-red-400 bg-red-500/10' : 'text-app-textSecondary hover:text-white hover:bg-white/[0.06]'"
        :title="voiceStore.isDeafened ? 'Activar sonido' : 'Ensordecer'"
        @click="voiceStore.toggleDeafen()"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 18v-6a9 9 0 0118 0v6" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z" />
          <path v-if="voiceStore.isDeafened" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3l18 18" />
        </svg>
      </button>

      <button
        type="button"
        class="p-2 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        :class="screenShareStore.isSharing ? 'text-emerald-400 bg-emerald-500/10' : 'text-app-textSecondary hover:text-white hover:bg-white/[0.06]'"
        :title="screenShareStore.isSharing ? 'Dejar de compartir pantalla' : 'Compartir pantalla'"
        @click="toggleShare"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </button>

      <button
        type="button"
        class="p-2 rounded-custom text-app-textSecondary hover:text-red-400 hover:bg-red-500/10 transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        title="Desconectar"
        @click="voiceStore.leaveVoice()"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
      </button>
    </div>

    <ScreenShareQualityModal
      :show="showQualityPicker"
      @close="showQualityPicker = false"
      @confirm="onQualityConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useVoiceStore } from '../stores/voice';
import type { VoiceParticipant } from '../stores/voice';
import { useScreenShareStore } from '../stores/screenShare';
import { SCREEN_SHARE_PRESETS } from '../lib/screenShare/presets';
import type { ScreenShareOptions } from '../lib/screenShare/presets';
import UserAvatar from './UserAvatar.vue';
import ScreenShareQualityModal from './ScreenShareQualityModal.vue';

const voiceStore = useVoiceStore();
const screenShareStore = useScreenShareStore();

const showQualityPicker = ref(false);

const participants = computed(() => voiceStore.getParticipants(voiceStore.connectedChannelId));

const toggleShare = () => {
  if (screenShareStore.isSharing) {
    screenShareStore.stopSharing();
  } else {
    showQualityPicker.value = true;
  }
};

const onQualityConfirm = (options: ScreenShareOptions) => {
  showQualityPicker.value = false;
  screenShareStore.startSharing(options);
};

const watchParticipant = (participant: VoiceParticipant) => {
  if (!participant.shareId) return;
  screenShareStore.watchShare(participant.socketId, participant.shareId, participant.username);
};

const sharingTooltip = (participant: VoiceParticipant): string => {
  const info = participant.sharingInfo;
  if (!info) return 'Mirar transmisión';
  const presetLabel = SCREEN_SHARE_PRESETS.find(p => p.id === info.presetId)?.label ?? info.presetId;
  return `Compartiendo · ${presetLabel}${info.audio ? ' · audio' : ''}`;
};
</script>
