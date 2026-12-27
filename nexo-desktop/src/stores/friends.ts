import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import api from '../api/axios';
import { useAuthStore } from './auth';
import { hydrateCache, persistCache, clearPersistedCache, NEXO_CACHE_FRIENDS_KEY, NEXO_CACHE_PENDING_REQUESTS_KEY } from '../composables/persistedCache';

export interface Friend {
    id: string;
    username: string;
    tag: string;
    avatarUrl: string | null;
    status: string;
}

export interface FriendRequest {
    id: string;
    senderId: string;
    receiverId: string;
    status: string;
    createdAt: string;
    sender: {
        id: string;
        username: string;
        tag: string;
        avatarUrl: string | null;
    };
}

export const useFriendsStore = defineStore('friends', () => {
    // Hidratados del caché local para pintar la lista sin esperar la red. La
    // presencia guardada no es fiable: arrancan desconectados hasta el fetch.
    const friends = ref<Friend[]>(
        (hydrateCache<Friend[]>(NEXO_CACHE_FRIENDS_KEY, 1) ?? []).map(f => ({ ...f, status: 'offline' }))
    );
    const pendingRequests = ref<FriendRequest[]>(
        hydrateCache<FriendRequest[]>(NEXO_CACHE_PENDING_REQUESTS_KEY, 1) ?? []
    );
    // ¿Ya respondió el primer fetch de amigos? Antes de eso, una lista vacía
    // significa "cargando", no "no tenés amigos".
    const hasFetched = ref(false);
    watch(friends, (list) => persistCache(NEXO_CACHE_FRIENDS_KEY, 1, list), { deep: true });
    watch(pendingRequests, (list) => persistCache(NEXO_CACHE_PENDING_REQUESTS_KEY, 1, list), { deep: true });
    const searchResults = ref<Friend[]>([]);
    const isSearching = ref(false);
    const isLoading = ref(false);

    const fetchFriends = async () => {
        const token = useAuthStore().token;
        isLoading.value = true;
        try {
            const response = await api.get('/friends');
            // La sesión pudo terminar en vuelo: no repoblar el caché.
            if (useAuthStore().token !== token) return;
            friends.value = response.data;
        } catch (error) {
            console.error('[FriendsStore - fetchFriends Error]', error);
        } finally {
            isLoading.value = false;
            hasFetched.value = true;
        }
    };

    const fetchPendingRequests = async () => {
        const token = useAuthStore().token;
        try {
            const response = await api.get('/friends/requests/pending');
            if (useAuthStore().token !== token) return;
            pendingRequests.value = response.data;
        } catch (error) {
            console.error('[FriendsStore - fetchPendingRequests Error]', error);
        }
    };

    // Loads friends + pending requests at most once per FRESH_MS, deduping
    // concurrent callers onto the same in-flight promise. Components that
    // mount together (sidebar + main view) no longer fire duplicate requests.
    const FRESH_MS = 30_000;
    let loadedAt = 0;
    let inFlight: Promise<void> | null = null;

    const ensureLoaded = (): Promise<void> => {
        if (inFlight) return inFlight;
        if (Date.now() - loadedAt < FRESH_MS) return Promise.resolve();

        inFlight = Promise.all([fetchFriends(), fetchPendingRequests()])
            .then(() => {
                loadedAt = Date.now();
            })
            .finally(() => {
                inFlight = null;
            });
        return inFlight;
    };

    // Solo la última búsqueda puede escribir resultados: una respuesta lenta
    // de un texto anterior no debe pisar a la actual.
    let searchSeq = 0;
    const searchUsers = async (query: string) => {
        const seq = ++searchSeq;
        if (!query.trim()) {
            searchResults.value = [];
            isSearching.value = false;
            return;
        }

        isSearching.value = true;
        try {
            const response = await api.get(`/users/search?q=${encodeURIComponent(query)}`);
            if (seq === searchSeq) searchResults.value = response.data;
        } catch (error) {
            console.error('[FriendsStore - searchUsers Error]', error);
            if (seq === searchSeq) searchResults.value = [];
        } finally {
            if (seq === searchSeq) isSearching.value = false;
        }
    };

    const sendFriendRequest = async (receiverId: string) => {
        try {
            await api.post('/friends/request', { receiverId });
            // Remover de resultados de búsqueda
            searchResults.value = searchResults.value.filter(u => u.id !== receiverId);
            return { success: true };
        } catch (error: any) {
            const message = error.response?.data?.error || 'Error al enviar solicitud';
            return { success: false, error: message };
        }
    };

    // Aceptar, rechazar y eliminar se reflejan al instante y se deshacen si el
    // servidor responde con error.
    const acceptRequest = async (requestId: string) => {
        const request = pendingRequests.value.find(r => r.id === requestId);
        const wasFriend = !!request && friends.value.some(f => f.id === request.sender.id);
        pendingRequests.value = pendingRequests.value.filter(r => r.id !== requestId);
        if (request) addFriend({ ...request.sender, status: 'offline' });
        try {
            await api.patch(`/friends/request/${requestId}/accept`);
            void fetchFriends(); // trae la presencia real del nuevo amigo
            return { success: true };
        } catch (error: any) {
            if (request) {
                if (!wasFriend) removeFriendLocally(request.sender.id);
                addPendingRequest(request);
            }
            const message = error.response?.data?.error || 'Error al aceptar solicitud';
            return { success: false, error: message };
        }
    };

    const rejectRequest = async (requestId: string) => {
        const request = pendingRequests.value.find(r => r.id === requestId);
        pendingRequests.value = pendingRequests.value.filter(r => r.id !== requestId);
        try {
            await api.patch(`/friends/request/${requestId}/reject`);
            return { success: true };
        } catch (error: any) {
            if (request) addPendingRequest(request);
            const message = error.response?.data?.error || 'Error al rechazar solicitud';
            return { success: false, error: message };
        }
    };

    // Estado de la relación con otro usuario: self | friends | pending_sent | pending_received | none
    const getFriendStatus = async (userId: string): Promise<{ status: string; requestId?: string }> => {
        try {
            const response = await api.get(`/friends/status/${userId}`);
            return response.data;
        } catch (error) {
            console.error('[FriendsStore - getFriendStatus Error]', error);
            return { status: 'none' };
        }
    };

    const removeFriend = async (userId: string) => {
        const friend = friends.value.find(f => f.id === userId);
        removeFriendLocally(userId);
        try {
            await api.delete(`/friends/${userId}`);
            return { success: true };
        } catch (error: any) {
            if (friend) addFriend(friend);
            const message = error.response?.data?.error || 'Error al eliminar amigo';
            return { success: false, error: message };
        }
    };

    const clearSearch = () => {
        searchSeq++; // descarta la respuesta de una búsqueda aún en vuelo
        isSearching.value = false;
        searchResults.value = [];
    };

    const updateFriendStatus = (friendId: string, status: string) => {
        const friend = friends.value.find(f => f.id === friendId);
        if (friend) {
            friend.status = status;
        }
    };

    // Granular socket-driven mutations (no REST calls inside these actions)

    const addPendingRequest = (request: FriendRequest) => {
        if (pendingRequests.value.some(r => r.id === request.id)) return;
        pendingRequests.value.unshift(request);
    };

    const addFriend = (friend: Friend) => {
        if (friends.value.some(f => f.id === friend.id)) return;
        friends.value.push(friend);
    };

    const removeFriendLocally = (userId: string) => {
        friends.value = friends.value.filter(f => f.id !== userId);
    };

    // Clear all per-user state (logout / account switch).
    const reset = () => {
        friends.value = [];
        pendingRequests.value = [];
        searchResults.value = [];
        isSearching.value = false;
        isLoading.value = false;
        loadedAt = 0;
        inFlight = null;
        searchSeq++;
        hasFetched.value = false;
        clearPersistedCache(NEXO_CACHE_FRIENDS_KEY, NEXO_CACHE_PENDING_REQUESTS_KEY);
    };

    return {
        reset,
        friends,
        pendingRequests,
        searchResults,
        isSearching,
        isLoading,
        hasFetched,
        ensureLoaded,
        fetchFriends,
        fetchPendingRequests,
        searchUsers,
        sendFriendRequest,
        acceptRequest,
        rejectRequest,
        getFriendStatus,
        removeFriend,
        clearSearch,
        updateFriendStatus,
        addPendingRequest,
        addFriend,
        removeFriendLocally,
    };
});
