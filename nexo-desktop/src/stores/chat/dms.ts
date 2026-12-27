import { ref, watch, type Ref } from 'vue';
import type { Socket } from 'socket.io-client';
import { useAuthStore } from '../auth';
import { useCommunityStore } from '../community';
import api from '../../api/axios';
import { toast } from '../../composables/useToast';
import { hydrateCache, persistCache, clearPersistedCache, NEXO_CACHE_DM_CONVERSATIONS_KEY, NEXO_CACHE_DM_PREVIEWS_KEY, NEXO_LAST_LOCATION_KEY } from '../../composables/persistedCache';
import type { ChatMessage, DMConversation, DMFriend, LastMessage } from './types';
import type { RichProfileFields } from './socketHandlers';

export interface DMStateDeps {
    activeChannelId: Ref<string>;
    homeView: Ref<'friends' | 'requests'>;
    shouldShowFriends: Ref<boolean>;
    socket: Ref<Socket | null>;
    fetchMessages: (channelId: string) => Promise<void>;
    // Bound to messageCache.seedFetchedMessages — lets openDM consume the
    // first message page the backend already returns (P1j) without this
    // module knowing about the message cache's internals.
    seedMessages: (channelId: string, messages: ChatMessage[]) => void;
}

// DM conversation list, unread/preview state and typing indicators.
// Extracted verbatim from stores/chat.ts.
export function useDMState(deps: DMStateDeps) {
    const { activeChannelId, homeView, shouldShowFriends, socket, fetchMessages, seedMessages } = deps;

    const activeDMUser = ref<DMFriend | null>(null);

    // Fuente de verdad de la lista de DMs (desacoplada del array de amigos):
    // cada entrada referencia el canal y el otro participante. friendId/
    // channelId lookups go through a `.find()` over this instead of a
    // separate Map — the list is small (one entry per DM ever opened).
    // Seeded from the persisted cache for an instant sidebar paint;
    // fetchDMConversations() always revalidates right after. lastMessages is
    // persisted too so the previews don't flash "Sin mensajes" on boot;
    // unread counts are not, a stale badge would be misleading.
    const conversations = ref<DMConversation[]>(hydrateCache<DMConversation[]>(NEXO_CACHE_DM_CONVERSATIONS_KEY, 1) ?? []);
    // Unread counts: friendId -> count
    const unreadCounts = ref<Map<string, number>>(new Map());
    // Last messages: friendId -> LastMessage
    const lastMessages = ref<Map<string, LastMessage>>(
        new Map(hydrateCache<Array<[string, LastMessage]>>(NEXO_CACHE_DM_PREVIEWS_KEY, 1) ?? [])
    );
    watch(lastMessages, (map) => persistCache(NEXO_CACHE_DM_PREVIEWS_KEY, 1, Array.from(map)), { deep: true });

    // Usuarios escribiendo en el canal activo: userId -> username
    const typingUsers = ref<Map<string, string>>(new Map());
    const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();
    // ¿La lista ya vino del servidor en esta sesión? (no solo del caché local)
    let conversationsSynced = false;
    // ¿Ya terminó el primer fetch? Antes, una lista vacía significa "cargando".
    const hasFetchedConversations = ref(false);
    // Evita refetches redundantes de la lista de DMs ante ráfagas de mensajes.
    let isResyncingConversations = false;

    const getUnreadCount = (friendId: string): number => {
        return unreadCounts.value.get(friendId) || 0;
    };

    const getLastMessage = (friendId: string): LastMessage | null => {
        return lastMessages.value.get(friendId) || null;
    };

    const clearUnread = (friendId: string) => {
        unreadCounts.value.set(friendId, 0);
    };

    const clearTyping = () => {
        typingUsers.value.clear();
        typingTimers.forEach(t => clearTimeout(t));
        typingTimers.clear();
    };

    // Called from the `user_typing` socket handler (channel/DM-agnostic —
    // gated by activeChannelId there).
    const noteTyping = (userId: string, username: string) => {
        typingUsers.value.set(userId, username);
        // Re-disparar la expiración de este usuario
        const existingTimer = typingTimers.get(userId);
        if (existingTimer) clearTimeout(existingTimer);
        typingTimers.set(userId, setTimeout(() => {
            typingUsers.value.delete(userId);
            typingTimers.delete(userId);
        }, 3000));
    };

    // Sets the preview for the currently-open DM (no-op if none is open).
    const setActiveDMLastMessage = (entry: LastMessage) => {
        if (activeDMUser.value) {
            lastMessages.value.set(activeDMUser.value.id, entry);
        }
    };

    const fetchDMConversations = async () => {
        try {
            const response = await api.get('/friends/dm/conversations');
            // Session may have ended while in flight: never re-populate (and
            // persist) a logged-out user's data.
            if (!useAuthStore().token) return;

            if (response.status === 200) {
                const data = response.data;
                if (import.meta.env.DEV) console.log('[FETCH] Conversaciones DM received:', data);

                // La respuesta del backend es la fuente de verdad de la lista de DMs.
                const nextConversations: DMConversation[] = [];

                data.forEach((conv: any) => {
                    const friendId = conv.friend.id;
                    const channelId = conv.channelId;

                    nextConversations.push({ channelId, friend: conv.friend });

                    // Use lastUnreadMessage as preview if there are unreads, otherwise use lastMessage
                    const previewMessage = conv.unreadCount > 0 && conv.lastUnreadMessage
                        ? conv.lastUnreadMessage
                        : conv.lastMessage;

                    if (previewMessage) {
                        lastMessages.value.set(friendId, {
                            content: previewMessage.content,
                            isMine: previewMessage.isMine,
                            createdAt: previewMessage.createdAt
                        });
                    }

                    // Set unread count from backend
                    if (conv.unreadCount > 0) {
                        unreadCounts.value.set(friendId, conv.unreadCount);
                    }
                });

                conversations.value = nextConversations;
                conversationsSynced = true;
                persistCache(NEXO_CACHE_DM_CONVERSATIONS_KEY, 1, conversations.value);
            }
        } catch (error: any) {
            console.error('[FETCH] Error fetching DM conversations:', error.response?.status, error);
        } finally {
            hasFetchedConversations.value = true;
        }
    };

    // Trabajo común a ambas rutas de openDM: cambia el canal activo, une el
    // socket y dispara la carga de mensajes (ya cache-aware vía fetchMessages).
    const activateDM = (friend: DMFriend, channelId: string) => {
        clearUnread(friend.id);
        homeView.value = 'friends';
        activeDMUser.value = friend;
        persistCache(NEXO_LAST_LOCATION_KEY, 1, { dmUserId: friend.id });

        // Abrir un DM siempre saca de la vista de comunidad activa — si no se
        // limpia, el Dashboard sigue mostrando el sidebar/layout de esa
        // comunidad encima del DM (p. ej. al abrir un DM desde el perfil de
        // un miembro dentro de una comunidad).
        const communityStore = useCommunityStore();
        communityStore.activeCommunityId = '';

        if (activeChannelId.value && activeChannelId.value !== channelId) {
            // Equivalent to chat.ts's leaveChannel() for the OLD channel: the
            // immediate `activeChannelId.value = channelId` right below makes
            // leaveChannel's own activeChannelId reset a no-op here, so only
            // the socket leave + typing clear matter.
            if (socket.value) socket.value.emit('leave_channel', activeChannelId.value);
            clearTyping();
        }

        activeChannelId.value = channelId;
        if (socket.value) {
            socket.value.emit('join_channel', channelId);
        }

        void fetchMessages(channelId);
    };

    // Bumped on every openDM call. A cache-miss POST that resolves after a
    // newer openDM (any friend) must not activate its now-stale DM on top.
    let openDMSeq = 0;

    const openDM = async (friend: DMFriend) => {
        const authStore2 = useAuthStore();
        if (!authStore2.token) return;
        const seq = ++openDMSeq;

        // Canal ya conocido (p. ej. un DM que ya está en el sidebar): activar
        // de inmediato sin esperar red. Una conversación oculta no está en
        // `conversations`, así que reabrirla pasa por el POST de abajo. El POST
        // en segundo plano solo hace falta mientras la lista venga del caché
        // local, que puede incluir un DM ocultado desde otro equipo.
        const known = conversations.value.find(c => c.friend.id === friend.id);
        if (known) {
            activateDM(friend, known.channelId);
            if (conversationsSynced) return;
            api.post(`/friends/dm/${friend.id}`).catch(error => {
                console.error('[OPENDM] Error re-sincronizando DM:', error.response?.status, error);
            });
            return;
        }

        try {
            const response = await api.post(`/friends/dm/${friend.id}`);
            const data = response.data;

            if (!conversations.value.some(c => c.channelId === data.channelId)) {
                conversations.value.push({ channelId: data.channelId, friend });
            }

            // Superseded by a newer openDM while this request was in flight.
            if (seq !== openDMSeq) return;

            // P1(j): getOrCreateDM now returns the first message page inline.
            // Seed the cache with it so activateDM's fetchMessages() call
            // below sees a fresh cache hit and skips the redundant GET (see
            // messageCache's 5s freshness gate). Older/degraded backends that
            // don't send `messages` fall back to the old fetchMessages()-driven path.
            const seededMessages: ChatMessage[] | null = Array.isArray(data.messages) ? data.messages : null;
            if (seededMessages) {
                seedMessages(data.channelId, seededMessages);
            }

            activateDM(friend, data.channelId);

            // activateDM's fetchMessages() call is now a cache-hit skipping the
            // GET, so applyFetchedMessages' own DM-preview update never runs
            // for this page (it also requires activeDMUser/activeChannelId to
            // already be set, which they aren't yet at seed time above) — set
            // the preview explicitly from the seeded page instead.
            if (seededMessages && seededMessages.length > 0) {
                const last = seededMessages[seededMessages.length - 1];
                setActiveDMLastMessage({
                    content: last.content,
                    isMine: last.userId === authStore2.user?.id,
                    createdAt: last.createdAt,
                });
            }
        } catch (error: any) {
            console.error('[OPENDM] Error:', error.response?.status, error);
        }
    };

    const closeDM = () => {
        if (activeChannelId.value && socket.value) {
            socket.value.emit('leave_channel', activeChannelId.value);
        }
        activeChannelId.value = '';
        activeDMUser.value = null;
        shouldShowFriends.value = false;
        // DM cache is kept warm for instant re-open (stale-while-revalidate).
    };

    const closeDMAndGoToFriends = () => {
        homeView.value = 'friends';
        shouldShowFriends.value = true;
        closeDM();
    };

    // Abrir la vista dedicada de solicitudes de amistad desde el sidebar.
    const goToRequests = () => {
        homeView.value = 'requests';
        closeDM();
    };

    // Ocultar una conversación DM solo para el usuario actual (persistente en backend).
    // Reaparece cuando llega un nuevo mensaje (el backend resetea los flags).
    const hideConversation = async (channelId: string) => {
        const hidden = conversations.value.find(c => c.channelId === channelId);
        conversations.value = conversations.value.filter(c => c.channelId !== channelId);

        // Si era la conversación activa, cerrarla
        if (activeChannelId.value === channelId) {
            closeDM();
        }
        try {
            await api.patch(`/friends/dm/conversations/${channelId}/hide`);
        } catch (error: any) {
            console.error('[HIDE] Error ocultando conversación:', error.response?.status, error);
            if (hidden) addDMConversationIfMissing(channelId, hidden.friend);
            toast.error('No se pudo ocultar la conversación.');
        }
    };

    // Called from the `new_message` socket handler for the DM/unread side of
    // things (the cache splice itself is messageCache.applyIncomingMessage).
    const handleIncomingMessage = (message: ChatMessage & { clientNonce?: string }) => {
        const authStore2 = useAuthStore();

        if (message.channelId === activeChannelId.value) {
            // Update last message if this is the active DM
            if (activeDMUser.value) {
                lastMessages.value.set(activeDMUser.value.id, {
                    content: message.content,
                    isMine: message.userId === authStore2.user?.id,
                    createdAt: message.createdAt
                });
            }
        } else {
            // Check if this message is from a DM channel we know
            const friendId = conversations.value.find(c => c.channelId === message.channelId)?.friend.id;

            // Only count messages authored by the other participant. The
            // sender also receives the event in their own user room (DM
            // delivery is per-participant), so guarding on the author keeps
            // a user's own messages from inflating unread on other tabs.
            if (friendId && message.userId !== authStore2.user?.id) {
                // Increment unread if we're not in this DM
                const current = unreadCounts.value.get(friendId) || 0;
                unreadCounts.value.set(friendId, current + 1);

                // Update last message
                lastMessages.value.set(friendId, {
                    content: message.content,
                    isMine: false,
                    createdAt: message.createdAt
                });
            }

            // Un new_message en un canal no activo siempre es un DM (los
            // mensajes de comunidad solo llegan al canal abierto). Si no está
            // en la lista, el backend acaba de remostrarlo (estaba oculto):
            // resincronizar para que reaparezca, incluso tras recargar cuando
            // `conversations` aún no tiene la entrada.
            const inList = conversations.value.some(c => c.channelId === message.channelId);
            if (!inList && !isResyncingConversations) {
                isResyncingConversations = true;
                void fetchDMConversations().finally(() => {
                    isResyncingConversations = false;
                });
            }
        }
    };

    // `friend_status` socket handler: reflect status on DM conversations/active DM.
    const updateFriendStatusInConversations = (userId: string, status: string) => {
        conversations.value.forEach(conv => {
            if (conv.friend.id === userId) {
                conv.friend.status = status;
            }
        });
        if (activeDMUser.value?.id === userId) {
            activeDMUser.value.status = status;
        }
    };

    // `user_updated` socket handler: patch active DM + DM list entries.
    const applyUserUpdateToConversations = (
        u: { id: string; username: string; avatarUrl: string | null },
        applyRichFields: (target: RichProfileFields) => void
    ) => {
        if (activeDMUser.value?.id === u.id) {
            activeDMUser.value.username = u.username;
            activeDMUser.value.avatarUrl = u.avatarUrl;
            applyRichFields(activeDMUser.value);
        }

        conversations.value.forEach(conv => {
            if (conv.friend.id === u.id) {
                conv.friend.username = u.username;
                conv.friend.avatarUrl = u.avatarUrl;
                applyRichFields(conv.friend);
            }
        });
    };

    // `dm_created` socket handler.
    const addDMConversationIfMissing = (channelId: string, friend: DMFriend) => {
        if (!conversations.value.some(c => c.channelId === channelId)) {
            conversations.value.push({ channelId, friend });
        }
    };

    // Clear all per-user DM state (memory only — DMs are not persisted).
    const reset = () => {
        clearTyping();
        isResyncingConversations = false;
        conversationsSynced = false;
        hasFetchedConversations.value = false;

        conversations.value = [];
        unreadCounts.value.clear();
        lastMessages.value.clear();
        activeDMUser.value = null;
        clearPersistedCache(NEXO_CACHE_DM_CONVERSATIONS_KEY, NEXO_CACHE_DM_PREVIEWS_KEY);
    };

    return {
        activeDMUser,
        conversations,
        hasFetchedConversations,
        unreadCounts,
        lastMessages,
        typingUsers,
        getUnreadCount,
        getLastMessage,
        clearUnread,
        clearTyping,
        noteTyping,
        setActiveDMLastMessage,
        fetchDMConversations,
        activateDM,
        openDM,
        closeDM,
        closeDMAndGoToFriends,
        goToRequests,
        hideConversation,
        handleIncomingMessage,
        updateFriendStatusInConversations,
        applyUserUpdateToConversations,
        addDMConversationIfMissing,
        reset,
    };
}

export type ChatDMState = ReturnType<typeof useDMState>;
