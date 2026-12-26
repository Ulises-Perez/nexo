<template>
  <div class="flex-1 flex flex-col bg-app-surface min-h-0">
    <!-- Content header -->
    <header class="h-[44px] min-h-[44px] px-5 hairline-b flex items-center justify-end bg-app-surface/90 backdrop-blur-md z-10">
      <div class="flex items-center gap-2">
        <div role="tablist" aria-label="Filtro de amigos" class="flex items-center gap-1 bg-white/[0.03] p-0.5 rounded-custom border border-white/5">
          <button
            v-for="t in FILTER_TABS"
            :key="t.id"
            type="button"
            role="tab"
            :aria-selected="activeTab === t.id"
            class="px-2.5 py-1 text-[11.5px] font-medium rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
            :class="activeTab === t.id ? 'bg-white/10 text-white' : 'text-app-textSecondary hover:text-white'"
            @click="activeTab = t.id"
          >
            {{ t.label }}
          </button>
        </div>
        <button
          type="button"
          class="h-7 px-3 rounded-custom bg-app-accent hover:bg-app-accentHover text-white text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
          @click="activeTab = 'add'"
        >
          Añadir amigo
        </button>
      </div>
    </header>

    <!-- Body -->
    <main class="flex-1 overflow-y-auto px-6 py-5">
      <!-- Friends list -->
      <template v-if="activeTab === 'online' || activeTab === 'all'">
        <!-- Primera carga sin caché: todavía no se sabe si hay amigos -->
        <div v-if="friendsStore.friends.length === 0 && !friendsStore.hasFetched" class="h-full flex items-center justify-center text-[12.5px] text-app-textMuted gap-2">
          <div class="w-4 h-4 border-2 border-white/10 border-t-app-accent rounded-full animate-spin"></div>
          Cargando amigos…
        </div>

        <!-- No friends at all: full empty state -->
        <div v-else-if="friendsStore.friends.length === 0" class="flex-1 h-full flex flex-col items-center justify-center text-center gap-4">
          <div class="w-16 h-16 rounded-custom bg-white/[0.04] flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-app-textMuted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <p class="text-[13px] text-app-textMuted">Todavía no tenés amigos.</p>
          <button
            type="button"
            class="h-7 px-3 rounded-custom bg-app-accent hover:bg-app-accentHover text-white text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
            @click="activeTab = 'add'"
          >
            Añadir amigo
          </button>
        </div>

        <template v-else>
          <p class="text-[10px] font-mono uppercase tracking-wider text-app-textMuted px-2 mb-2">
            {{ filteredFriends.title }} — {{ filteredFriends.count }}
          </p>
          <div v-if="filteredFriends.list.length === 0" class="py-8 text-center text-[12.5px] text-app-textMuted">
            No hay nadie conectado ahora.
          </div>
          <div v-else class="space-y-0.5">
            <div
              v-for="friend in filteredFriends.list"
              :key="friend.id"
              class="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-custom hover:bg-white/[0.04] cursor-pointer transition-colors"
              @click="chatStore.openDM(friend)"
              @pointerenter="prefetchDM(friend.id)"
              @pointerleave="cancelPrefetch"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <UserAvatar :username="friend.username" :avatarUrl="friend.avatarUrl" :status="friend.status" size="sm" />
                <div class="flex flex-col min-w-0">
                  <span class="text-[13px] font-medium text-white truncate">{{ friend.username }}</span>
                  <span class="text-[12px] text-app-textMuted truncate">{{ friend.status === 'online' ? 'En línea' : 'Desconectado' }}</span>
                </div>
              </div>
              <div class="hidden group-hover:flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  class="p-1.5 rounded-custom text-app-textSecondary hover:text-white hover:bg-white/[0.08] transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
                  title="Enviar mensaje"
                  @click.stop="chatStore.openDM(friend)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="p-1.5 rounded-custom text-app-textSecondary hover:text-white hover:bg-white/[0.08] transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
                  title="Ver perfil"
                  @click.stop="profileStore.open(friend.id)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </template>
      </template>

      <!-- Add Friend View -->
      <div v-if="activeTab === 'add'" class="max-w-md">
        <h2 class="text-[15px] font-semibold text-white mb-1.5">Añadir amigo</h2>
        <p class="text-[12.5px] text-app-textMuted mb-4">Podés añadir amigos usando su nombre de usuario.</p>

        <div class="relative">
          <input
            type="text"
            v-model="searchQuery"
            @input="onSearchInput"
            placeholder="Nombre de usuario de Nexo…"
            class="w-full h-9 px-3 rounded-custom bg-black/30 border border-white/10 text-[13px] text-white placeholder:text-app-textMuted focus:outline-none focus:border-app-accent/50"
          />
        </div>

        <!-- Search Results -->
        <div v-if="searchQuery.trim()" class="mt-3">
          <div v-if="friendsStore.searchResults.length === 0 && (isTyping || friendsStore.isSearching)" class="text-app-textMuted text-[12.5px] py-2 flex items-center gap-2">
            <div class="w-4 h-4 border-2 border-white/10 border-t-app-accent rounded-full animate-spin"></div>
            Buscando…
          </div>
          <div v-else-if="friendsStore.searchResults.length === 0" class="text-app-textMuted text-[12.5px] py-2">No se encontraron usuarios.</div>
          <div v-else class="space-y-1">
            <div
              v-for="user in friendsStore.searchResults"
              :key="user.id"
              class="flex items-center justify-between py-2 px-2.5 rounded-custom bg-white/[0.03] hover:bg-white/[0.06] transition-colors"
            >
              <div class="flex items-center gap-2.5">
                <UserAvatar :username="user.username" :avatarUrl="user.avatarUrl" status="offline" size="sm" />
                <span class="text-[13px] font-medium text-white">{{ user.username }}</span>
              </div>
              <div v-if="isFriend(user.id)" class="text-[11.5px] font-medium px-3 py-1.5 text-emerald-400">Amigos</div>
              <div v-else-if="hasPendingRequest(user.id)" class="text-[11.5px] font-medium px-3 py-1.5 text-app-textMuted">Pendiente</div>
              <button
                v-else
                type="button"
                class="bg-app-accent hover:bg-app-accentHover text-white text-[11.5px] font-medium px-3 py-1.5 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
                @click="sendRequest(user.id)"
              >
                Enviar solicitud
              </button>
            </div>
          </div>
        </div>

        <div class="mt-4">
          <p v-if="requestSent" class="text-emerald-400 font-medium text-[12.5px] flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            ¡Solicitud enviada!
          </p>
          <p v-if="requestError" class="text-red-400 font-medium text-[12.5px]">{{ requestError }}</p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted, watch } from 'vue';
import { useFriendsStore } from '../stores/friends';
import { useChatStore } from '../stores/chat';
import { useUserProfileStore } from '../stores/userProfile';
import UserAvatar from './UserAvatar.vue';
import { prefetchDM, cancelPrefetch } from '../composables/prefetch';

const friendsStore = useFriendsStore();
const chatStore = useChatStore();
const profileStore = useUserProfileStore();

const FILTER_TABS: { id: 'online' | 'all'; label: string }[] = [
  { id: 'online', label: 'Conectados' },
  { id: 'all', label: 'Todos' },
];

const activeTab = ref<'online' | 'all' | 'add'>('all');
const searchQuery = ref('');
const requestSent = ref(false);
const requestError = ref('');

let searchTimeout: ReturnType<typeof setTimeout> | null = null;
let requestSentTimeout: ReturnType<typeof setTimeout> | null = null;

// Watch for shouldShowFriends to change tab when closing DM from sidebar
watch(() => chatStore.shouldShowFriends, (shouldShow) => {
  if (shouldShow) {
    activeTab.value = 'all';
    chatStore.shouldShowFriends = false;
  }
});

const filteredFriends = computed(() => {
  if (activeTab.value === 'online') {
    const list = friendsStore.friends.filter(f => f.status === 'online');
    return { title: 'En línea', count: list.length, list };
  }
  return { title: 'Todos los amigos', count: friendsStore.friends.length, list: friendsStore.friends };
});

// Entre la tecla y la búsqueda no hay que anunciar "sin resultados".
const isTyping = ref(false);

const onSearchInput = () => {
  if (searchTimeout) clearTimeout(searchTimeout);
  isTyping.value = true;
  searchTimeout = setTimeout(() => {
    isTyping.value = false;
    friendsStore.searchUsers(searchQuery.value);
  }, 200);
};

const sendRequest = async (userId: string) => {
  requestError.value = '';
  // Confirmación inmediata; si el servidor la rechaza, se reemplaza por el error.
  const query = searchQuery.value;
  const results = friendsStore.searchResults;
  requestSent.value = true;
  searchQuery.value = '';
  friendsStore.clearSearch();
  if (requestSentTimeout) clearTimeout(requestSentTimeout);
  requestSentTimeout = setTimeout(() => {
    requestSent.value = false;
    requestSentTimeout = null;
  }, 4000);

  const result = await friendsStore.sendFriendRequest(userId);
  if (result.success) return;
  requestSent.value = false;
  requestError.value = result.error || 'Error al enviar solicitud';
  // Devolver la búsqueda, salvo que ya se esté escribiendo otra.
  if (!searchQuery.value) {
    searchQuery.value = query;
    friendsStore.searchResults = results;
  }
};

const isFriend = (userId: string): boolean => {
  return friendsStore.friends.some(f => f.id === userId);
};

const hasPendingRequest = (userId: string): boolean => {
  return friendsStore.pendingRequests.some(
    r => r.senderId === userId || r.receiverId === userId
  );
};

// Friends and pending requests are loaded once by HomeSidebar (mounted for
// the whole home/DM view, i.e. longer than this component) through
// friendsStore.ensureLoaded(); no second fetch here.

onUnmounted(() => {
  if (searchTimeout) clearTimeout(searchTimeout);
  if (requestSentTimeout) clearTimeout(requestSentTimeout);
});
</script>
