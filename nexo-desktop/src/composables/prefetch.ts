// Precarga lo que probablemente se abra enseguida, para que al abrirlo ya esté
// en memoria: al detener el puntero sobre un canal, DM o comunidad, y un poco
// después del arranque para lo más reciente.
import { useAuthStore } from '../stores/auth';
import { useChatStore } from '../stores/chat';
import { useCommunityStore } from '../stores/community';

// Espera corta para no pedir todo lo que el cursor solo atraviesa.
const HOVER_DELAY_MS = 60;
const WARM_UP_ITEMS = 4;

let hoverTimer: ReturnType<typeof setTimeout> | null = null;

export const cancelPrefetch = () => {
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = null;
};

const onIntent = (run: () => void) => {
    cancelPrefetch();
    hoverTimer = setTimeout(run, HOVER_DELAY_MS);
};

const defaultChannelId = (communityId: string): string | undefined =>
    useCommunityStore().communities
        .find(c => c.id === communityId)
        ?.categories.flatMap(cat => cat.channels)
        .find(ch => ch.type !== 'voice')?.id;

const loadCommunity = async (communityId: string) => {
    const channelId = defaultChannelId(communityId);
    await Promise.all([
        useCommunityStore().prefetchMembers(communityId),
        channelId ? useChatStore().prefetchMessages(channelId) : undefined,
    ]);
};

export const prefetchChannel = (channelId: string) =>
    onIntent(() => void useChatStore().prefetchMessages(channelId));

export const prefetchDM = (friendId: string) => {
    const known = useChatStore().conversations.find(c => c.friend.id === friendId);
    if (known) prefetchChannel(known.channelId);
};

export const prefetchCommunity = (communityId: string) => onIntent(() => void loadCommunity(communityId));

// De a una petición por vez, para no competir con lo que pida el usuario.
export const warmUpCaches = async () => {
    const auth = useAuthStore();
    const chat = useChatStore();
    const token = auth.token;
    const lastAt = (friendId: string) => Date.parse(chat.getLastMessage(friendId)?.createdAt ?? '') || 0;

    const recentDMs = [...chat.conversations]
        .sort((a, b) => lastAt(b.friend.id) - lastAt(a.friend.id))
        .slice(0, WARM_UP_ITEMS);
    for (const conversation of recentDMs) {
        if (auth.token !== token || !chat.hasRoomToPrefetch()) return;
        await chat.prefetchMessages(conversation.channelId);
    }
    for (const community of useCommunityStore().communities.slice(0, WARM_UP_ITEMS)) {
        if (auth.token !== token || !chat.hasRoomToPrefetch()) return;
        await loadCommunity(community.id);
    }
};
