<template>
  <div class="h-screen w-screen flex flex-col bg-app-surface text-app-textPrimary overflow-hidden">
    <AppNavbar
      @open-quick-switcher="onOpenQuickSwitcher"
      @open-user-panel="showUserPanel = true"
    />

    <div class="flex-1 flex overflow-hidden min-h-0">
      <SidebarRail
        @select-home="onSidebarHome"
        @select-community="onSidebarSelectCommunity"
        @create="showCreateModal = true"
      />

      <AppSidebar>
        <!-- Home: amigos, solicitudes y conversaciones -->
        <template v-if="!activeCommunity">
          <div :key="'home'" class="panel-settle space-y-1">
            <h2 class="px-1.5 pb-1.5 text-[15px] font-semibold tracking-tight text-app-textPrimary">Inicio</h2>
            <HomeSidebar @select-view="onSidebarView" />
            <SidebarSection title="Mensajes directos">
              <DMList />
            </SidebarSection>
          </div>
        </template>

        <!-- Comunidad: su encabezado con acciones, y su árbol de canales -->
        <template v-else>
          <div :key="activeCommunity.id" class="panel-settle space-y-1">
            <div class="flex items-center gap-2.5 px-1.5 pb-2">
              <UserAvatar
                :username="activeCommunity.name"
                :avatarUrl="activeCommunity.iconUrl"
                size="xs"
                :showStatus="false"
              />
              <div class="min-w-0 flex-1">
                <h2 class="truncate text-[15px] font-semibold tracking-tight text-app-textPrimary">{{ activeCommunity.name }}</h2>
                <p v-if="activeMemberCount" class="text-[11px] text-app-textMuted">
                  {{ activeMemberCount }} {{ activeMemberCount === 1 ? 'miembro' : 'miembros' }}
                </p>
              </div>
            <template v-if="focusedCommunity">
              <button
                type="button"
                popovertarget="community-actions-menu"
                class="community-actions-trigger shrink-0 w-7 h-7 flex items-center justify-center rounded-custom text-app-textSecondary hover:text-white hover:bg-white/[0.06] transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
                title="Opciones de la comunidad"
                aria-label="Opciones de la comunidad"
                @keydown.esc="onCommunityActionsEscape"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <circle cx="12" cy="5" r="1.5" />
                  <circle cx="12" cy="12" r="1.5" />
                  <circle cx="12" cy="19" r="1.5" />
                </svg>
              </button>
              <div
                id="community-actions-menu"
                popover="auto"
                class="community-actions-panel menu-appear w-52 rounded-custom bg-app-elevated p-1.5 hairline-t hairline-r hairline-b hairline-l"
                @keydown.esc="onCommunityActionsEscape"
              >
                <button
                  v-if="canInviteFocused"
                  type="button"
                  class="w-full text-left px-2.5 py-2 rounded-custom text-[13px] text-app-accentText hover:bg-app-accentMuted transition-colors"
                  @click="closeCommunityActionsMenu(); generateAndCopyInvite(focusedCommunity.id)"
                >
                  Invitar
                </button>
                <button
                  v-if="canManageChannelsFocused"
                  type="button"
                  class="w-full text-left px-2.5 py-2 rounded-custom text-[13px] text-app-textSecondary hover:bg-white/[0.06] hover:text-white transition-colors"
                  @click="closeCommunityActionsMenu(); openCreateChannel(focusedCommunity.id, '')"
                >
                  Crear canal
                </button>
                <button
                  v-if="canManageChannelsFocused"
                  type="button"
                  class="w-full text-left px-2.5 py-2 rounded-custom text-[13px] text-app-textSecondary hover:bg-white/[0.06] hover:text-white transition-colors"
                  @click="closeCommunityActionsMenu(); openCreateCategory(focusedCommunity.id)"
                >
                  Crear categoría
                </button>
                <button
                  type="button"
                  class="w-full text-left px-2.5 py-2 rounded-custom text-[13px] text-app-textSecondary hover:bg-white/[0.06] hover:text-white transition-colors"
                  @click="closeCommunityActionsMenu(); openCommunitySettings(focusedCommunity.id)"
                >
                  Ajustes de la comunidad
                </button>
                <button
                  v-if="focusedCommunity.ownerId !== authStore.user?.id"
                  type="button"
                  class="w-full text-left px-2.5 py-2 rounded-custom text-[13px] text-red-400 hover:bg-red-500/10 transition-colors"
                  @click="closeCommunityActionsMenu(); handleLeaveCommunity(focusedCommunity.id, focusedCommunity.name)"
                >
                  Salir de la comunidad
                </button>
              </div>
            </template>
            </div>

            <ChannelList
              :categories="activeCommunity.categories"
              :active-channel-id="communityStore.activeChannelId"
              :community-id="activeCommunity.id"
              @select-channel="selectChannel"
              @create-channel="onCreateChannel({ communityId: activeCommunity.id, categoryId: $event })"
            />
          </div>
        </template>
      </AppSidebar>

      <div class="flex-1 flex flex-col min-w-0 bg-app-surface overflow-hidden relative">
        <div v-if="!communityStore.activeCommunityId && !chatStore.activeDMUser" class="flex-1 flex flex-col relative">
          <FriendRequests v-if="chatStore.homeView === 'requests'" />
          <HomeMain v-else />
        </div>
        <ChatArea v-else />
      </div>

      <!-- Right inspector: community members or a DM's user card. Opened via
           ChatArea's header icon button, closed via the X inside the panel.
           Never shown for Home. -->
      <aside
        v-if="inspectorOpen && (communityStore.activeCommunityId || chatStore.activeDMUser)"
        class="w-[240px] min-w-[240px] max-w-[240px] bg-app-sidebar hairline-l flex flex-col z-20"
      >
        <MemberList v-if="communityStore.activeCommunityId && !chatStore.activeDMUser" :communityId="communityStore.activeCommunityId" />
        <DMUserCard v-else-if="chatStore.activeDMUser" :user="chatStore.activeDMUser" />
      </aside>
    </div>

    <!-- Quick Switcher (Ctrl+K / navbar trigger) -->
    <QuickSwitcher
      :show="showQuickSwitcher"
      @close="showQuickSwitcher = false"
      @select-community="onQuickSwitcherSelectCommunity"
      @select-channel="onQuickSwitcherSelectChannel"
    />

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
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { useChatStore } from '../stores/chat';
import { useCommunityStore, Permissions } from '../stores/community';
import { useVoiceStore } from '../stores/voice';
import { useScreenShareStore } from '../stores/screenShare';
import type { Socket } from 'socket.io-client';
import HomeMain from '../components/HomeMain.vue';
import FriendRequests from '../components/FriendRequests.vue';
import AppNavbar from '../components/AppNavbar.vue';
import AppSidebar, { type SidebarTab } from '../components/AppSidebar.vue';
import SidebarRail from '../components/SidebarRail.vue';
import SidebarSection from '../components/SidebarSection.vue';
import ChannelList from '../components/ChannelList.vue';
import DMList from '../components/DMList.vue';
import HomeSidebar from '../components/HomeSidebar.vue';
import UserAvatar from '../components/UserAvatar.vue';
import QuickSwitcher from '../components/QuickSwitcher.vue';
import ChatArea from '../components/ChatArea.vue';
import MemberList from '../components/MemberList.vue';
import DMUserCard from '../components/DMUserCard.vue';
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
import { hydrateCache, persistCache, NEXO_LAST_LOCATION_KEY, SIDEBAR_TAB_KEY } from '../composables/persistedCache';
import { useCommunitySwitcherState } from '../composables/communitySwitcher';
import { useInspectorState } from '../composables/inspector';
import { warmUpCaches, cancelPrefetch } from '../composables/prefetch';

const authStore = useAuthStore();
const chatStore = useChatStore();
const communityStore = useCommunityStore();
const voiceStore = useVoiceStore();
const screenShareStore = useScreenShareStore();
const userSettingsStore = useUserSettingsStore();
const router = useRouter();

const showCreateModal = ref(false);
const showUserPanel = ref(false);
const showQuickSwitcher = ref(false);
const { inspectorOpen } = useInspectorState();

const sidebarTab = ref<SidebarTab>('home');
const communityBrowserResetKey = ref(0);
const focusedCommunityId = ref('');

const resetCommunityBrowser = () => {
  communityBrowserResetKey.value += 1;
};

const showCommunitiesOverview = () => {
  sidebarTab.value = 'communities';
  resetCommunityBrowser();
};

// Registered on the socket's Manager (`socket.io`) in onMounted, removed in
// onUnmounted — the Manager can outlive a single socket instance.
let handleVoiceReconnect: (() => void) | null = null;
// Precarga diferida: que no compita con las peticiones del arranque.
const WARM_UP_DELAY_MS = 1500;
let warmUpTimer: ReturnType<typeof setTimeout> | null = null;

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

const focusedCommunity = computed(() =>
  communityStore.communities.find(c => c.id === focusedCommunityId.value) ?? null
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

// Folded from the old CommunityHeader.vue: the focused-community row's menu,
// now a native popover rendered inside CommunitySwitcher only while focused.
const canInviteFocused = computed(() =>
  focusedCommunityId.value ? communityStore.can(Permissions.CREATE_INVITES, focusedCommunityId.value) : false
);
const canManageChannelsFocused = computed(() =>
  focusedCommunityId.value ? communityStore.can(Permissions.MANAGE_CHANNELS, focusedCommunityId.value) : false
);
const communityActionsMenu = () =>
  document.getElementById('community-actions-menu') as (HTMLElement & { hidePopover?: () => void }) | null;

const isCommunityActionsMenuOpen = () => communityActionsMenu()?.matches(':popover-open') === true;

const closeCommunityActionsMenu = () => {
  communityActionsMenu()?.hidePopover?.();
};

const onCommunityActionsEscape = (event: KeyboardEvent) => {
  if (!isCommunityActionsMenuOpen()) return;
  closeCommunityActionsMenu();
  event.preventDefault();
  event.stopPropagation();
};

const onOpenQuickSwitcher = () => {
  showQuickSwitcher.value = true;
};

// A DM/community/channel selected from the quick switcher.
const onQuickSwitcherSelectCommunity = async (communityId: string) => {
  await selectCommunity(communityId);
  showCommunitiesOverview();
};

const onQuickSwitcherSelectChannel = async (payload: { communityId: string; channelId: string }) => {
  if (communityStore.activeCommunityId !== payload.communityId) {
    chatStore.closeDM();
    communityStore.setActiveCommunity(payload.communityId);
    syncVoiceForCommunity(payload.communityId);
  }
  await selectChannel(payload.channelId);
  showCommunitiesOverview();
};

// The sidebar's Canales section follows the *active* community (the one whose
// channels the content column shows), not the picker's internal focus.
const activeCommunity = computed(
  () => communityStore.communities.find(community => community.id === communityStore.activeCommunityId) ?? null
);

// Real member count for the active community — shown in the panel header, and
// hidden while it is still zero/unknown instead of claiming "0 miembros".
const activeMemberCount = computed(() => communityStore.activeMembers?.length ?? 0);

const onCreateChannel = (payload: { communityId: string; categoryId: string }) => {
  openCreateChannel(payload.communityId, payload.categoryId);
};

// Global app shortcuts don't fire while the user is typing in a text field —
// except the navbar's own quick-switcher trigger, which is a <button> (never
// an input target), so it's unaffected by this guard.
const isTypingTarget = (el: Element | null): boolean => {
  if (!el) return false;
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return true;
  return (el as HTMLElement).isContentEditable === true;
};

// Community switcher: pinned-community Ctrl/⌘+1..3 shortcuts, app-wide.
const { pinnedIds, noteRecent } = useCommunitySwitcherState();
const onGlobalKeydown = (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    if (isTypingTarget(document.activeElement)) return;
    e.preventDefault();
    showQuickSwitcher.value = true;
    return;
  }

  if (!e.ctrlKey && !e.metaKey) return;
  const index = Number(e.key) - 1;
  if (!(index >= 0 && index < 3)) return;
  const communityId = pinnedIds.value[index];
  if (!communityId) return;
  e.preventDefault();
  noteRecent(communityId);
  void selectPinnedCommunity(communityId);
};

const selectPinnedCommunity = async (communityId: string) => {
  await selectCommunity(communityId);
  showCommunitiesOverview();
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

// The Home surface rows (and the rail's Home tile) reuse that same cleanup.
const onSidebarView = (view: 'friends' | 'requests') => {
  goHome();
  if (view === 'requests') chatStore.goToRequests();
};

const onSidebarHome = () => onSidebarView('friends');

// Choosing a community from the rail also points the community actions menu at
// it, so the header's permissions always describe what the panel is showing.
const onSidebarSelectCommunity = (communityId: string) => {
  focusedCommunityId.value = communityId;
  selectCommunity(communityId);
};

watch(
  () => communityStore.activeCommunityId,
  (id) => {
    if (id) focusedCommunityId.value = id;
  }
);

// Selecting the "Inicio" tab replaces the old rail's dedicated home button:
// it must also clear whatever community/DM was active so the content column
// actually shows Home instead of staying on the last channel.
watch(sidebarTab, (next, prev) => {
  if (next === 'home' && prev !== 'home') goHome();
});

watch(focusedCommunityId, (id) => {
  if (!id) closeCommunityActionsMenu();
});
watch(focusedCommunity, (community) => {
  if (!community) closeCommunityActionsMenu();
});

const selectChannel = async (channelId: string) => {
  // Look up the channel before branching so an id that isn't in the active
  // community's categories (stale click, race with a channel deletion) is a
  // plain no-op instead of falling through into the text branch below.
  const community = communityStore.communities.find(c => c.id === communityStore.activeCommunityId);
  const channel = community?.categories.flatMap(cat => cat.channels).find(ch => ch.id === channelId);
  if (!channel) return;

  // Voice channel: just select it and join voice, no chat fetch. The text
  // room stays joined in the background (chatStore.activeChannelId untouched)
  // so unread counts keep working. Gate the join on the EFFECTIVE connection
  // state (voiceStore.connectedChannelId), not on selection — selection alone
  // can't tell "already connected" from "selected but disconnected/failed",
  // which made rejoining after leaving voice (or retrying a failed join) a
  // dead click. Selection itself is still set unconditionally, it's cheap.
  if (channel.type === 'voice') {
    communityStore.setActiveChannel(channelId);
    if (voiceStore.connectedChannelId !== channelId) {
      voiceStore.joinVoice(channelId);
    }
    return;
  }

  // Text channel: skip only when BOTH the selection and the actually-joined
  // room already match this channel — selection alone isn't enough, since it
  // can point at a voice channel while the joined text room lags behind
  // (e.g. after chatStore.closeDM() clears chatStore.activeChannelId but
  // leaves communityStore.activeChannelId untouched on return from a DM).
  if (communityStore.activeChannelId === channelId && chatStore.activeChannelId === channelId) return;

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
  sidebarTab.value = 'communities';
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
  window.addEventListener('keydown', onGlobalKeydown);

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

  // Derive the initial sidebar tab from what was just restored: an active
  // community wins over the persisted tab, while DMs remain reachable from
  // Inicio now that the dedicated Messages tab no longer exists.
  const persistedSidebarTab = hydrateCache<string>(SIDEBAR_TAB_KEY, 1);
  const restoredSidebarTab: SidebarTab = persistedSidebarTab === 'communities' ? 'communities' : 'home';
  if (persistedSidebarTab !== 'home' && persistedSidebarTab !== 'communities') persistCache(SIDEBAR_TAB_KEY, 1, 'home');
  sidebarTab.value = communityStore.activeCommunityId
    ? 'communities'
    : restoredSidebarTab;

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

  warmUpTimer = setTimeout(() => void warmUpCaches(), WARM_UP_DELAY_MS);

  // A community joined via invite right before navigating here: activate it
  // now that the list is loaded — wins over the restored location.
  const pendingId = communityStore.pendingCommunityId;
  if (pendingId) {
    communityStore.pendingCommunityId = '';
    if (communityStore.communities.some(c => c.id === pendingId)) {
      await selectCommunity(pendingId);
      sidebarTab.value = 'communities';
    }
  } else if (communityStore.activeCommunityId) {
    // Restored location revalidated against the fresh list: fall back to
    // Home if the community/channel no longer exists.
    const community = communityStore.communities.find(c => c.id === communityStore.activeCommunityId);
    const channelStillExists = community?.categories.some(cat => cat.channels.some(ch => ch.id === communityStore.activeChannelId));
    if (!community || !channelStillExists) {
      // sidebarTab's watcher clears the active community/DM back to Home.
      sidebarTab.value = 'home';
    }
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKeydown);
  screenShareStore.unbindSocket();
  voiceStore.unbindSocket();
  if (handleVoiceReconnect && chatStore.socket) {
    (chatStore.socket as unknown as Socket).io.off('reconnect', handleVoiceReconnect);
  }
  handleVoiceReconnect = null;
  if (warmUpTimer) clearTimeout(warmUpTimer);
  cancelPrefetch();
  chatStore.disconnectSocket();
});
</script>

<style scoped>
/* Same anchor-positioning approach as CommunitySwitcher.vue: pin the "···"
   menu under its trigger, with a fixed fallback where anchor positioning
   isn't available. */
.community-actions-trigger {
  anchor-name: --community-actions-trigger;
}

.community-actions-panel {
  position: fixed;
  margin: 0;
  top: 106px;
  right: 12px;
  left: auto;
  bottom: auto;
}

@supports (anchor-name: --a) {
  .community-actions-panel {
    position-anchor: --community-actions-trigger;
    top: calc(anchor(bottom) + 6px);
    right: anchor(right);
    left: auto;
  }
}
</style>
