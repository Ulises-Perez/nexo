<template>
  <div class="flex-1 flex flex-col bg-[#0e0e10] relative">
    <!-- Channel Header -->
    <header class="channel-header h-[52px] flex items-center px-5 border-b border-white/[0.06] z-10">
      <h3 v-if="chatStore.activeChannelId" class="font-semibold text-[15px] text-gray-200 flex items-center gap-2">
        <span class="text-gray-500 text-lg font-normal">#</span>
        {{ channelName }}
      </h3>
      <h3 v-else-if="chatStore.activeDMUser" class="font-semibold text-[15px] text-gray-200 flex items-center gap-3">
        <UserAvatar
          :username="chatStore.activeDMUser.username"
          :avatarUrl="chatStore.activeDMUser.avatarUrl"
          :status="chatStore.activeDMUser.status"
          size="md"
        />
        <div class="flex flex-col">
          <span>{{ chatStore.activeDMUser.username }}</span>
          <span class="text-[11px] text-gray-500 flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full" :class="chatStore.activeDMUser.status === 'online' ? 'bg-emerald-400' : 'bg-gray-500'"></span>
            {{ chatStore.activeDMUser.status === 'online' ? 'En línea' : 'Desconectado' }}
          </span>
        </div>
      </h3>
      <h3 v-else class="font-medium text-[14px] text-gray-600 flex items-center gap-2">
        Selecciona un canal
      </h3>

      <!-- Header actions -->
      <div class="ml-auto flex items-center gap-1">
        <button
          v-if="!chatStore.activeDMUser && communityStore.activeCommunityId"
          @click="showMemberList = !showMemberList"
          class="p-2 rounded-lg transition-all duration-200"
          :class="showMemberList ? 'text-gray-200 bg-white/[0.06]' : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.06]'"
          title="Lista de miembros"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        </button>
        <button
          v-if="chatStore.activeDMUser"
          @click="showDMCard = !showDMCard"
          class="p-2 rounded-lg transition-all duration-200"
          :class="showDMCard ? 'text-gray-200 bg-white/[0.06]' : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.06]'"
          title="Información del usuario"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </button>
        <button
          v-if="chatStore.activeDMUser"
          @click="chatStore.closeDM()"
          class="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </header>

    <!-- Cuerpo: mensajes + lista de miembros -->
    <div class="flex-1 flex overflow-hidden">
    <div class="flex-1 flex flex-col min-w-0">
    <!-- Messages Timeline -->
    <main
      ref="messagesContainer"
      class="flex-1 overflow-y-auto channel-messages"
      id="messages-container"
      @scroll="handleScroll"
    >

      <!-- Spinner de carga de mensajes más antiguos (scroll hacia arriba) -->
      <div v-if="isLoadingOlder" class="flex items-center justify-center py-3">
        <div class="w-5 h-5 border-2 border-white/10 border-t-indigo-400 rounded-full animate-spin"></div>
        <span class="ml-2 text-[12px] text-gray-500">Cargando...</span>
      </div>

      <!-- Empty state: no channel selected -->
      <div v-if="!chatStore.activeChannelId && !chatStore.activeDMUser" class="flex flex-col items-center justify-center h-full">
        <div class="w-20 h-20 mb-5 rounded-3xl bg-white/[0.03] flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
          </svg>
        </div>
        <p class="text-[14px] text-gray-600 font-medium">Selecciona un canal para empezar a chatear</p>
      </div>

      <!-- Loading: first page for this channel still in flight -->
      <div v-else-if="chatStore.isLoadingHistory && chatStore.messages.length === 0" class="flex flex-col items-center justify-center h-full">
        <div class="w-8 h-8 border-2 border-white/10 border-t-indigo-400 rounded-full animate-spin"></div>
      </div>

      <!-- Empty state: no messages -->
      <div v-else-if="chatStore.messages.length === 0" class="flex flex-col items-center justify-center h-full">
        <div class="w-20 h-20 mb-5 rounded-3xl bg-white/[0.03] flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <p v-if="chatStore.activeDMUser" class="text-[14px] text-gray-500 font-medium">Envía un mensaje para iniciar la conversación</p>
        <p v-else class="text-[14px] text-gray-600 font-medium">Sé el primero en enviar un mensaje en este canal</p>
      </div>

      <!-- Message list -->
      <MessageList v-else ref="messageListRef" :messages="chatStore.messages" />
    </main>

    <!-- Indicador de "escribiendo..." -->
    <div class="h-5 px-5 flex items-center">
      <p v-if="typingText" class="text-[12px] text-gray-400 italic flex items-center gap-1.5">
        <span class="flex gap-0.5">
          <span class="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
          <span class="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
          <span class="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
        </span>
        {{ typingText }}
      </p>
    </div>

    <!-- Message input -->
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
    </div>

    <!-- Lista de miembros (sidebar derecha) -->
    <MemberList
      v-if="showMemberList && !chatStore.activeDMUser && communityStore.activeCommunityId"
      :communityId="communityStore.activeCommunityId"
    />

    <!-- Tarjeta de información del usuario en DM (sidebar derecha) -->
    <DMUserCard
      v-if="chatStore.activeDMUser && showDMCard"
      :user="chatStore.activeDMUser"
    />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import MessageList from './MessageList.vue';
import MessageInput from './MessageInput.vue';
import UserAvatar from './UserAvatar.vue';
import MemberList from './MemberList.vue';
import DMUserCard from './DMUserCard.vue';
import { useChatStore } from '../stores/chat';
import { useCommunityStore } from '../stores/community';

const chatStore = useChatStore();
const communityStore = useCommunityStore();

// Lista de miembros: visible por defecto, ocultable. La preferencia se recuerda.
const showMemberList = ref(localStorage.getItem('nexo_show_members') !== 'false');
watch(showMemberList, (val) => {
  localStorage.setItem('nexo_show_members', String(val));
});

// Tarjeta de info del usuario en DM: visible por defecto.
const showDMCard = ref(true);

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
watch(() => chatStore.activeChannelId, async () => {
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
  const community = communityStore.communities.find(c => c.id === communityStore.activeCommunityId);
  if (!community) return '';
  const channel = community.categories.flatMap(c => c.channels).find(ch => ch.id === chatStore.activeChannelId);
  return channel?.name ?? 'general';
});

const inputPlaceholder = computed(() => {
  if (chatStore.activeDMUser) {
    return `Mensaje a @${chatStore.activeDMUser.username}`;
  }
  if (chatStore.activeChannelId) {
    return `Enviar un mensaje en #${channelName.value}`;
  }
  return 'Selecciona un canal';
});
</script>
