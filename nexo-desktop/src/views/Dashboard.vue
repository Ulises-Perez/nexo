<template>
  <div class="flex h-screen bg-gray-900 text-white font-sans overflow-hidden">
    <!-- 1. Leftmost Sidebar (Servers/Communities List) -->
    <nav class="w-[72px] h-full bg-[#141517] flex flex-col items-center py-3 gap-2 flex-shrink-0 z-20">
      <!-- Nexo Home Button -->
      <div 
        @click="goHome"
        class="nav-squircle w-12 h-12 bg-[#25262b] text-gray-400 flex items-center justify-center cursor-pointer transition-all duration-200 overflow-hidden"
        :class="{ '!bg-indigo-500 !text-white shadow-lg shadow-indigo-500/25': !communityStore.activeCommunityId && !chatStore.activeDMUser }"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
        </svg>
      </div>

      <div class="h-[2px] w-8 bg-white/[0.06] rounded-full mx-auto my-1"></div>

      <!-- Community Icons -->
      <div class="flex-1 overflow-y-auto w-full flex flex-col items-center gap-2 custom-scrollbar">
        <div 
          v-for="community in communityStore.communities" 
          :key="community.id"
          @click="selectCommunity(community.id)"
          class="relative group w-full flex justify-center py-0.5"
        >
          <!-- Active Indicator (Pill) -->
          <div class="absolute left-0 top-1/2 -translate-y-1/2 w-[4px] bg-white rounded-r-full transition-all duration-200"
               :class="communityStore.activeCommunityId === community.id ? 'h-10' : 'h-0 group-hover:h-5'">
          </div>

          <!-- Punto de no leídos: visible solo si hay no leídos
               y la comunidad no es la activa, para no chocar con la píldora activa. -->
          <div
            v-if="communityStore.activeCommunityId !== community.id && communityStore.getCommunityUnread(community.id) > 0"
            class="absolute left-0 top-1/2 -translate-y-1/2 w-[8px] h-[8px] bg-white rounded-full shadow-lg"
          ></div>

          <!-- The Icon (Squircle) -->
          <div 
            class="nav-squircle w-12 h-12 bg-[#25262b] text-gray-400 flex items-center justify-center cursor-pointer transition-all duration-200 overflow-hidden font-bold text-lg"
            :class="communityStore.activeCommunityId === community.id ? '!bg-indigo-500 !text-white shadow-lg shadow-indigo-500/25' : 'hover:!bg-indigo-500/80 hover:!text-white'"
          >
            <img v-if="community.iconUrl" :src="community.iconUrl" alt="Server Icon" class="w-full h-full object-cover">
            <span v-else>{{ community.name.substring(0, 2).toUpperCase() }}</span>
          </div>
        </div>

        <!-- Create Community (+) Button -->
        <div 
          @click="showCreateModal = true"
          class="nav-squircle w-12 h-12 bg-[#25262b] text-emerald-500 flex items-center justify-center cursor-pointer transition-all duration-200 mt-2 flex-shrink-0 hover:!bg-emerald-500 hover:!text-white hover:shadow-lg hover:shadow-emerald-500/25"
          title="Añadir un servidor"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
        </div>
      </div>

      <div class="h-[2px] w-8 bg-white/[0.06] rounded-full mx-auto my-1"></div>

      <!-- User Profile Avatar (Bottom) -->
      <div class="relative flex-shrink-0">
        <div 
          @click="showUserPanel = !showUserPanel"
          class="nav-squircle w-12 h-12 cursor-pointer transition-all duration-200 overflow-hidden"
          :class="showUserPanel ? 'ring-2 ring-indigo-500/50 shadow-lg shadow-indigo-500/20' : 'hover:ring-2 hover:ring-white/10'"
        >
          <UserAvatar 
            :username="authStore.user?.username || ''" 
            :avatarUrl="authStore.user?.avatarUrl"
            :status="authStore.user?.status || 'offline'"
            size="lg"
            :showStatus="false"
          />
        </div>
        <!-- Online indicator dot -->
        <div 
          class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-[2.5px] border-[#141517]"
          :class="authStore.user?.status === 'online' ? 'bg-emerald-400' : 'bg-gray-500'"
        ></div>
      </div>
    </nav>

    <!-- 2. Secondary Sidebar (Channels List) -->
    <CommunitySidebar
      :communities="communityStore.communities"
      :activeCommunityId="communityStore.activeCommunityId"
      :activeChannelId="communityStore.activeChannelId"
      :currentUserId="authStore.user?.id"
      @select-channel="selectChannel"
      @generate-invite="generateAndCopyInvite"
      @leave="handleLeaveCommunity"
      @open-settings="openCommunitySettings"
      @create-channel="openCreateChannel"
      @create-category="openCreateCategory"
    />

    <!-- Main Chat Area -->
    <div v-if="!communityStore.activeCommunityId && !chatStore.activeDMUser" class="flex-1 flex flex-col bg-[#202124] relative">
      <FriendRequests v-if="chatStore.homeView === 'requests'" />
      <HomeMain v-else />
    </div>

    <!-- Chat Area (DM or Channel) -->
    <ChatArea v-else />

    <!-- User Panel Modal -->
    <UserPanel 
      :show="showUserPanel"
      @close="showUserPanel = false"
    />

    <!-- Create/Join Community Modal -->
    <CreateCommunityModal
      :show="showCreateModal"
      @cancel="showCreateModal = false"
      @created="handleCommunityCreated"
      @join="handleJoinByCode"
    />

    <!-- Create Channel Modal -->
    <CreateChannelModal
      :show="!!channelModalCommunityId"
      :communityId="channelModalCommunityId"
      :categories="channelModalCategories"
      :preselectedCategoryId="channelModalCategoryId"
      @cancel="channelModalCommunityId = ''"
      @created="channelModalCommunityId = ''"
    />

    <!-- Create Category Modal -->
    <CreateCategoryModal
      :show="!!categoryModalCommunityId"
      :communityId="categoryModalCommunityId"
      @cancel="categoryModalCommunityId = ''"
      @created="categoryModalCommunityId = ''"
    />

    <!-- Community Settings Modal -->
    <CommunitySettingsModal
      :show="!!settingsCommunityId"
      :community="settingsCommunity"
      @close="settingsCommunityId = ''"
    />

    <!-- User Profile Modal (global) -->
    <UserProfileModal />

    <!-- User Settings Modal (global — launched from the panel and self-profile) -->
    <UserSettingsModal :show="userSettingsStore.isOpen" @close="userSettingsStore.close()" />

    <!-- Screen Share (global) -->
    <ScreenShareViewer />
    <ScreenShareSelfPreview />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { useChatStore } from '../stores/chat';
import { useCommunityStore } from '../stores/community';
import { useVoiceStore } from '../stores/voice';
import { useScreenShareStore } from '../stores/screenShare';
import type { Socket } from 'socket.io-client';
import HomeMain from '../components/HomeMain.vue';
import FriendRequests from '../components/FriendRequests.vue';
import UserAvatar from '../components/UserAvatar.vue';
import CommunitySidebar from '../components/CommunitySidebar.vue';
import ChatArea from '../components/ChatArea.vue';
import UserPanel from '../components/UserPanel.vue';
import CreateCommunityModal from '../components/CreateCommunityModal.vue';
import CreateChannelModal from '../components/CreateChannelModal.vue';
import CreateCategoryModal from '../components/CreateCategoryModal.vue';
import CommunitySettingsModal from '../components/CommunitySettingsModal.vue';
import UserProfileModal from '../components/UserProfileModal.vue';
import UserSettingsModal from '../components/UserSettingsModal.vue';
import ScreenShareViewer from '../components/ScreenShareViewer.vue';
import ScreenShareSelfPreview from '../components/ScreenShareSelfPreview.vue';
import { useUserSettingsStore } from '../stores/userSettings';
import { dialog } from '../composables/useDialog';
import { toast } from '../composables/useToast';
import { hydrateCache, persistCache, NEXO_LAST_LOCATION_KEY } from '../composables/persistedCache';

const authStore = useAuthStore();
const chatStore = useChatStore();
const communityStore = useCommunityStore();
const voiceStore = useVoiceStore();
const screenShareStore = useScreenShareStore();
const userSettingsStore = useUserSettingsStore();
const router = useRouter();

const showCreateModal = ref(false);
const showUserPanel = ref(false);

// Registered on the socket's Manager (`socket.io`) in onMounted, removed in
// onUnmounted — the Manager can outlive a single socket instance.
let handleVoiceReconnect: (() => void) | null = null;

// Modales de gestión de comunidad
const channelModalCommunityId = ref('');
const channelModalCategoryId = ref('');
const categoryModalCommunityId = ref('');
const settingsCommunityId = ref('');

const channelModalCategories = computed(() => {
  const community = communityStore.communities.find(c => c.id === channelModalCommunityId.value);
  return community?.categories ?? [];
});

const settingsCommunity = computed(() =>
  communityStore.communities.find(c => c.id === settingsCommunityId.value) ?? null
);

const openCommunitySettings = (communityId: string) => {
  settingsCommunityId.value = communityId;
};

const openCreateChannel = (communityId: string, categoryId: string) => {
  channelModalCategoryId.value = categoryId;
  channelModalCommunityId.value = communityId;
};

const openCreateCategory = (communityId: string) => {
  categoryModalCommunityId.value = communityId;
};

// Sincronizar el estado de voz de los canales de la comunidad activa
const syncVoiceForCommunity = (communityId: string) => {
  const community = communityStore.communities.find(c => c.id === communityId);
  if (!community) return;
  const voiceChannelIds = community.categories.flatMap(cat =>
    cat.channels.filter(ch => ch.type === 'voice').map(ch => ch.id)
  );
  voiceStore.syncVoiceStates(voiceChannelIds);
};

// Removed: a shallow watch(() => communityStore.communities, ...) used to
// reload members on every list change. It only ever fired on a full
// `communities.value` reassignment (fetchCommunities/removeCommunityLocally),
// never on the in-place mutations community_updated applies via
// applyCommunityChange — so it didn't actually cover live role/member deltas
// (those already patch activeMembers directly in the store). The store's own
// `watch(activeCommunityId, loadActiveMembers)` still covers first selection
// and explicit community switches.

const goHome = () => {
  chatStore.homeView = 'friends';
  chatStore.closeDM();
  communityStore.setActiveCommunity('');
  chatStore.leaveChannel();
  communityStore.setActiveChannel('');
};

const selectChannel = async (channelId: string) => {
  if (communityStore.activeChannelId === channelId) return;

  communityStore.setActiveChannel(channelId);
  // Join first so the active channel is set before fetch: on a cache hit the
  // stale-while-revalidate path can render the cached list immediately.
  chatStore.joinChannel(channelId);
  persistCache(NEXO_LAST_LOCATION_KEY, 1, { communityId: communityStore.activeCommunityId, channelId });
  await chatStore.fetchMessages(channelId);
  // El desplazamiento al fondo al abrir un canal lo maneja ChatArea (observa
  // activeChannelId y la lista de mensajes), de forma fiable en cache-hit y miss.
};

const selectCommunity = async (communityId: string) => {
  if (communityStore.activeCommunityId === communityId) {
    if (chatStore.activeDMUser) {
      chatStore.closeDM();
    }
    return;
  }

  chatStore.closeDM();
  communityStore.setActiveCommunity(communityId);
  syncVoiceForCommunity(communityId);

  // Por defecto abrir el primer canal de texto
  const community = communityStore.communities.find(c => c.id === communityId);
  const defaultChannelId = community?.categories.flatMap(c => c.channels).find(ch => ch.type !== 'voice')?.id ?? '';

  if (defaultChannelId) {
    await selectChannel(defaultChannelId);
  } else {
    chatStore.leaveChannel();
    communityStore.setActiveChannel('');
  }
};

const handleCommunityCreated = async (communityId: string) => {
  showCreateModal.value = false;
  await selectCommunity(communityId);
};

const handleJoinByCode = (code: string) => {
  showCreateModal.value = false;
  router.push(`/invite/${code}`);
};

const generateAndCopyInvite = async (communityId: string) => {
  const code = await communityStore.generateInviteCode(communityId);
  if (code) {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Código de invitación copiado al portapapeles: ' + code);
    } catch (err) {
      console.error('Error al copiar al portapapeles:', err);
      await dialog.prompt({ message: 'Copia tu código de invitación:', defaultValue: code });
    }
  } else {
    toast.error('Hubo un error al generar la invitación.');
  }
};

const handleLeaveCommunity = async (communityId: string, communityName: string) => {
  const confirmed = await dialog.confirm({
    message: `¿Estás seguro de que deseas salir de la comunidad "${communityName}"? Perderás acceso a todos sus canales.`,
    danger: true,
  });
  if (!confirmed) return;
  const wasActive = communityStore.activeCommunityId === communityId;
  const success = await communityStore.leaveCommunity(communityId);
  if (success) {
    if (wasActive) {
      chatStore.leaveChannel();
      communityStore.setActiveChannel('');
    }
  } else {
    toast.error('Hubo un error al intentar salir de la comunidad.');
  }
};

// Restores { communityId, channelId } or { dmUserId } from the last session
// against the hydrated (cached) communities/conversations, so a warm boot
// paints the last-visited view instead of resetting to Home. Runs
// synchronously, before any await, so it applies to the cache seeded at
// store creation — not whatever fetchCommunities/fetchDMConversations later
// bring back. Returns true if a location was restored.
const restoreLastLocation = (): boolean => {
  const saved = hydrateCache<{ communityId?: string; channelId?: string; dmUserId?: string }>(NEXO_LAST_LOCATION_KEY, 1);
  if (!saved) return false;

  if (saved.dmUserId) {
    const conv = chatStore.conversations.find(c => c.friend.id === saved.dmUserId);
    if (!conv) return false;
    chatStore.openDM(conv.friend);
    return true;
  }

  if (saved.communityId && saved.channelId) {
    const community = communityStore.communities.find(c => c.id === saved.communityId);
    const channelExists = community?.categories.some(cat => cat.channels.some(ch => ch.id === saved.channelId));
    if (!community || !channelExists) return false;
    communityStore.setActiveCommunity(saved.communityId);
    syncVoiceForCommunity(saved.communityId);
    void selectChannel(saved.channelId);
    return true;
  }

  return false;
};

onMounted(async () => {
  // Socket first (and everything that binds to it) so the handshake and the
  // boot-critical HTTP fetches below run concurrently instead of serially.
  chatStore.connectSocket();
  if (chatStore.socket) {
    voiceStore.bindSocket(chatStore.socket as unknown as Socket);
    screenShareStore.bindSocket(chatStore.socket as unknown as Socket);

    // Tras una reconexión, el roster de voz de la comunidad activa puede
    // haber quedado desactualizado (se perdieron los voice_state_update
    // emitidos mientras este socket estaba caído). Se resincroniza aparte
    // del auto-reingreso al canal propio que ya maneja voiceStore.bindSocket.
    // socket.io-client emite 'reconnect' en el Manager solo en reconexiones
    // reales, nunca en la conexión inicial.
    handleVoiceReconnect = () => {
      if (communityStore.activeCommunityId) {
        syncVoiceForCommunity(communityStore.activeCommunityId);
      }
    };
    (chatStore.socket as unknown as Socket).io.on('reconnect', handleVoiceReconnect);
  }

  // Restore the last-visited view from the hydrated cache before any await —
  // otherwise fall back to Home as before.
  if (!restoreLastLocation()) {
    chatStore.closeDM();
    communityStore.setActiveCommunity('');
    communityStore.setActiveChannel('');
  }

  const tasks: Promise<unknown>[] = [communityStore.fetchCommunities(), chatStore.fetchDMConversations()];
  // `user` is cache-hydrated so the shell paints at once; still revalidate
  // /users/me every boot (profile edits from another device, token validity).
  if (authStore.token) tasks.push(authStore.fetchUser());

  try {
    await Promise.all(tasks);
  } catch {
    // fetchUser/fetchCommunities/fetchDMConversations already swallow their
    // own errors (and the axios 401 interceptor already logs out on an
    // expired token) — this is a last-resort net so an unexpected rejection
    // never leaves a half-booted dashboard instead of routing to login.
    router.push('/login');
    return;
  }

  // A community joined via invite right before navigating here: activate it
  // now that the list is loaded — wins over the restored location.
  const pendingId = communityStore.pendingCommunityId;
  if (pendingId) {
    communityStore.pendingCommunityId = '';
    if (communityStore.communities.some(c => c.id === pendingId)) {
      await selectCommunity(pendingId);
    }
  } else if (communityStore.activeCommunityId) {
    // Restored location revalidated against the fresh list: fall back to
    // Home if the community/channel no longer exists.
    const community = communityStore.communities.find(c => c.id === communityStore.activeCommunityId);
    const channelStillExists = community?.categories.some(cat => cat.channels.some(ch => ch.id === communityStore.activeChannelId));
    if (!community || !channelStillExists) {
      chatStore.closeDM();
      communityStore.setActiveCommunity('');
      communityStore.setActiveChannel('');
    }
  }
});

onUnmounted(() => {
  screenShareStore.unbindSocket();
  voiceStore.unbindSocket();
  if (handleVoiceReconnect && chatStore.socket) {
    (chatStore.socket as unknown as Socket).io.off('reconnect', handleVoiceReconnect);
  }
  handleVoiceReconnect = null;
  chatStore.disconnectSocket();
});
</script>
