<template>
  <div class="flex-1 flex flex-col bg-app-surface relative min-h-0">
    <!-- Content header -->
    <header class="h-[44px] min-h-[44px] px-5 hairline-b flex items-center justify-end bg-app-surface/90 backdrop-blur-md z-10">
      <!-- Single affordance to open/close the right inspector (Miembros/Perfil).
           Content itself now follows the sidebar's channel selection — see
           showVoice below — instead of a Chat/Voz tab. -->
      <button
        type="button"
        class="w-7 h-7 flex items-center justify-center rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        :class="inspectorOpen ? 'bg-white/10 text-white' : 'text-app-textSecondary hover:text-white hover:bg-white/[0.06]'"
        :aria-pressed="inspectorOpen"
        :aria-label="inspectorLabel"
        :title="inspectorLabel"
        @click="toggleInspector()"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      </button>
    </header>

    <!-- Body -->
    <div class="flex-1 flex flex-col min-h-0">
      <!-- Selected channel is a voice channel -->
      <template v-if="showVoice">
        <VoicePanel v-if="isInCommunityVoice || voiceStore.isConnecting || voiceStore.isReconnecting" />
        <div v-else class="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <p class="text-[13px] text-app-textMuted">No estás en un canal de voz.</p>
          <div v-if="communityVoiceChannels.length" class="flex flex-col gap-1.5 w-full max-w-[240px]">
            <button
              v-for="ch in communityVoiceChannels"
              :key="ch.id"
              type="button"
              class="flex items-center gap-2 px-3 py-2 rounded-custom bg-white/[0.04] hover:bg-white/[0.08] text-app-textSecondary hover:text-white text-[12.5px] transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
              @click="voiceStore.joinVoice(ch.id)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
              <span class="truncate">{{ ch.name }}</span>
            </button>
          </div>
          <p v-else class="text-[12px] text-app-textMuted">Esta comunidad no tiene canales de voz.</p>
        </div>
      </template>

      <!-- Selected channel is text (or a DM) -->
      <template v-else>
        <main
          ref="messagesContainer"
          class="flex-1 overflow-y-auto px-6 py-5"
          id="messages-container"
          @scroll="handleScroll"
        >
          <!-- Spinner de carga de mensajes más antiguos (scroll hacia arriba) -->
          <div v-if="isLoadingOlder" class="flex items-center justify-center py-3">
            <div class="w-5 h-5 border-2 border-white/10 border-t-app-accent rounded-full animate-spin"></div>
            <span class="ml-2 text-[12px] text-app-textMuted">Cargando...</span>
          </div>

          <!-- Empty state: no channel selected -->
          <div v-if="!chatStore.activeChannelId && !chatStore.activeDMUser" class="flex flex-col items-center justify-center h-full">
            <div class="w-20 h-20 mb-5 rounded-custom bg-white/[0.03] flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-app-textMuted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
              </svg>
            </div>
            <p class="text-[14px] text-app-textMuted font-medium">Selecciona un canal para empezar a chatear</p>
          </div>

          <!-- Loading: first page for this channel still in flight -->
          <div v-else-if="chatStore.isLoadingHistory && chatStore.messages.length === 0" class="flex flex-col items-center justify-center h-full">
            <div class="w-8 h-8 border-2 border-white/10 border-t-app-accent rounded-full animate-spin"></div>
          </div>

          <!-- Empty state: no messages -->
          <div v-else-if="chatStore.messages.length === 0" class="flex flex-col items-center justify-center h-full">
            <div class="w-20 h-20 mb-5 rounded-custom bg-white/[0.03] flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-app-textMuted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p class="text-[14px] text-app-textMuted font-medium">
              {{ chatStore.activeDMUser ? 'Envía un mensaje para iniciar la conversación' : 'Sé el primero en enviar un mensaje en este canal' }}
            </p>
          </div>

          <!-- Message list -->
          <MessageList v-else ref="messageListRef" :messages="chatStore.messages" />
        </main>

        <!-- Indicador de "escribiendo..." -->
        <div class="h-5 px-6 flex items-center">
          <p v-if="typingText" class="text-[12px] text-app-textMuted italic flex items-center gap-1.5">
            <span class="flex gap-0.5">
              <span class="w-1 h-1 bg-app-textMuted rounded-full animate-typing-dot" style="animation-delay: 0ms"></span>
              <span class="w-1 h-1 bg-app-textMuted rounded-full animate-typing-dot" style="animation-delay: 150ms"></span>
              <span class="w-1 h-1 bg-app-textMuted rounded-full animate-typing-dot" style="animation-delay: 300ms"></span>
            </span>
            {{ typingText }}
          </p>
        </div>

        <!-- Composer -->
        <MessageInput
          :isInputEnabled="!!chatStore.activeChannelId || !!chatStore.activeDMUser"
          :placeholder="inputPlaceholder"
          :pendingAttachments="chatStore.pendingAttachments"
          @send="chatStore.sendMessage"
          @upload="chatStore.uploadFile"
          @remove-attachment="chatStore.removePendingAttachment"
          @clear-completed="chatStore.clearCompletedAttachments"
          @typing="chatStore.emitTyping()"
        />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import MessageList from './MessageList.vue';
import MessageInput from './MessageInput.vue';
import VoicePanel from './VoicePanel.vue';
import { useChatStore } from '../stores/chat';
import { useCommunityStore } from '../stores/community';
import { useVoiceStore } from '../stores/voice';
import { useInspectorState } from '../composables/inspector';

const chatStore = useChatStore();
const communityStore = useCommunityStore();
const voiceStore = useVoiceStore();
const { inspectorOpen, toggleInspector } = useInspectorState();

// ===================== Header inspector toggle =====================
const inspectorLabel = computed(() => (chatStore.activeDMUser ? 'Perfil' : 'Miembros'));

const activeCommunity = computed(() => communityStore.communities.find(c => c.id === communityStore.activeCommunityId) ?? null);

// The sidebar's selected channel (communityStore.activeChannelId) — distinct
// from chatStore.activeChannelId, which only tracks the joined text room and
// stays put while browsing a voice channel (see selectChannel in Dashboard.vue).
const selectedChannel = computed(() => {
  if (!communityStore.activeChannelId) return null;
  return activeCommunity.value?.categories.flatMap(c => c.channels).find(ch => ch.id === communityStore.activeChannelId) ?? null;
});
const showVoice = computed(() => !chatStore.activeDMUser && selectedChannel.value?.type === 'voice');

const communityVoiceChannels = computed(() =>
  activeCommunity.value?.categories.flatMap(c => c.channels).filter(ch => ch.type === 'voice') ?? []
);
const isInCommunityVoice = computed(() =>
  communityVoiceChannels.value.some(ch => ch.id === voiceStore.connectedChannelId)
);
// While a join or an auto-reconnect is in flight, connectedChannelId is still
// unset, so isInCommunityVoice alone would show the "No estás en un canal de
// voz" empty state (with its own join buttons) mid-connect — VoicePanel
// already renders a "Conectando…"/"Reconectando…" state for these, so extend
// the gate to keep it mounted instead of flashing the empty state and its
// join buttons, which could double-fire joinVoice for an in-flight attempt.

// ===================== Scroll de la timeline de mensajes =====================
const messagesContainer = ref<HTMLElement | null>(null);
const messageListRef = ref<InstanceType<typeof MessageList> | null>(null);
const isLoadingOlder = ref(false);
// ¿El usuario estaba cerca del fondo? Se actualiza en cada scroll y decide si
// un mensaje nuevo entrante debe auto-desplazar o respetar la lectura de historial.
const wasAtBottom = ref(true);

const SCROLL_TOP_THRESHOLD = 80;    // px desde arriba para cargar más antiguos
const NEAR_BOTTOM_THRESHOLD = 120;  // px desde el fondo para considerarse "abajo"

const scrollToBottom = () => {
  const el = messagesContainer.value;
  if (el) el.scrollTop = el.scrollHeight;
};

// Abrir un canal/DM siempre arranca abajo (más reciente). Cubre la ruta de
// cache-hit (instantánea) y la de cache-miss (tras resolver el fetch), porque
// el watcher de la lista de mensajes corre en ambos casos. (Los DMs también
// tienen activeChannelId.)
// Also fires when showVoice flips back to false: the chat <main> remounts
// (v-else branch) and needs its scroll position reset.
watch(() => [chatStore.activeChannelId, showVoice.value], async () => {
  isLoadingOlder.value = false;
  wasAtBottom.value = true;
  await nextTick();
  scrollToBottom();
});

// Cuando la lista de mensajes del canal activo se vuelve no vacía (p. ej. tras
// el fetch en cache-miss), asegurar que arranque abajo.
watch(
  () => chatStore.messages.length,
  async (len, prevLen) => {
    if (len === 0) return;
    // Solo auto-scroll cuando recién aparecen mensajes (apertura/fetch inicial).
    // Los mensajes entrantes vía socket se manejan aparte para respetar la lectura.
    if (prevLen === 0) {
      await nextTick();
      scrollToBottom();
    }
  }
);

// Mensaje ancla: el primero actualmente visible en el viewport, identificado
// por su id de DOM. Anclar por elemento (en vez de por diferencia de altura
// total) sigue siendo correcto aunque el store recorte mensajes recientes
// del otro extremo del array (tope MAX_MESSAGES_IN_MEMORY en chat.ts) — ese
// recorte nunca toca los mensajes viejos cercanos al ancla, ni el destape de
// filas ya cargadas via revealMore().
interface ScrollAnchor {
  prevHeight: number;
  anchorId: string | undefined;
  anchorOffset: number | null;
}

const captureScrollAnchor = (el: HTMLElement): ScrollAnchor => {
  const containerRectBefore = el.getBoundingClientRect();
  const anchorEl = Array.from(el.querySelectorAll<HTMLElement>('[data-msg-id]')).find(
    candidate => candidate.getBoundingClientRect().bottom > containerRectBefore.top
  );
  return {
    prevHeight: el.scrollHeight,
    anchorId: anchorEl?.dataset.msgId,
    anchorOffset: anchorEl ? anchorEl.getBoundingClientRect().top - containerRectBefore.top : null,
  };
};

const restoreScrollAnchor = (el: HTMLElement, anchor: ScrollAnchor) => {
  const newAnchorEl = anchor.anchorId
    ? el.querySelector<HTMLElement>(`[data-msg-id="${anchor.anchorId}"]`)
    : null;
  if (newAnchorEl && anchor.anchorOffset !== null) {
    // Restaurar el mismo mensaje a la misma posición relativa al viewport.
    const containerRectAfter = el.getBoundingClientRect();
    const newAnchorOffset = newAnchorEl.getBoundingClientRect().top - containerRectAfter.top;
    el.scrollTop += newAnchorOffset - anchor.anchorOffset;
  } else {
    // Fallback: sin ancla identificable, usar la diferencia de altura total.
    el.scrollTop = el.scrollHeight - anchor.prevHeight;
  }
};

const handleScrollTop = async (el: HTMLElement) => {
  isLoadingOlder.value = true;
  const anchor = captureScrollAnchor(el);
  // Canal al que pertenece esta carga: si el usuario cambia de canal mientras
  // está en vuelo, no aplicamos la restauración de scroll al canal nuevo.
  const loadingChannelId = chatStore.activeChannelId;
  try {
    const prepended = await chatStore.loadOlderMessages(loadingChannelId);
    if (prepended > 0 && chatStore.activeChannelId === loadingChannelId) {
      await nextTick();
      restoreScrollAnchor(el, anchor);
    }
  } finally {
    isLoadingOlder.value = false;
  }
};

// Un frame de scroll: primero destapa filas ya cargadas por MessageList
// (renderLimit windowing) sin tocar el store, y solo pide más historial al
// backend cuando ya no quedan filas ocultas por revelar.
const processScrollFrame = async () => {
  const el = messagesContainer.value;
  if (!el) return;

  // Recordar si el usuario está cerca del fondo (para mensajes entrantes).
  wasAtBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR_BOTTOM_THRESHOLD;

  if (el.scrollTop > SCROLL_TOP_THRESHOLD || isLoadingOlder.value) return;

  const list = messageListRef.value;
  if (list?.hasHiddenRows) {
    const anchor = captureScrollAnchor(el);
    list.revealMore();
    await nextTick();
    restoreScrollAnchor(el, anchor);
    return;
  }

  if (chatStore.getHasMoreOlder(chatStore.activeChannelId)) {
    await handleScrollTop(el);
  }
};

// rAF-throttled: coalesce bursts of native scroll events into one measurement
// (and one potential revealMore/loadOlderMessages call) per animation frame.
let scrollFrameQueued = false;
const handleScroll = () => {
  if (scrollFrameQueued) return;
  scrollFrameQueued = true;
  requestAnimationFrame(() => {
    scrollFrameQueued = false;
    processScrollFrame();
  });
};

// Mensaje nuevo entrante en el canal activo: solo auto-desplazar si el usuario
// ya estaba cerca del fondo; si está leyendo historial, no moverlo.
watch(
  () => chatStore.messages[chatStore.messages.length - 1]?.id,
  async (lastId, prevLastId) => {
    if (!lastId || lastId === prevLastId) return;
    if (!wasAtBottom.value) return;
    await nextTick();
    scrollToBottom();
  }
);

const typingText = computed(() => {
  const names = Array.from(chatStore.typingUsers.values());
  if (names.length === 0) return '';
  if (names.length === 1) return `${names[0]} está escribiendo...`;
  if (names.length === 2) return `${names[0]} y ${names[1]} están escribiendo...`;
  return 'Varias personas están escribiendo...';
});

const channelName = computed(() => {
  if (!chatStore.activeChannelId) return '';
  const channel = activeCommunity.value?.categories.flatMap(c => c.channels).find(ch => ch.id === chatStore.activeChannelId);
  return channel?.name ?? 'general';
});

const inputPlaceholder = computed(() => {
  if (chatStore.activeDMUser) {
    return `Escribe a ${chatStore.activeDMUser.username}…`;
  }
  if (chatStore.activeChannelId) {
    return `Escribe en #${channelName.value}…`;
  }
  return 'Selecciona un canal';
});
</script>
