import { reactive } from 'vue';
import api from '../api/axios';
import { hydrateCache, persistCache, clearPersistedCache, DM_PROFILE_CACHE_KEY } from './persistedCache';
import type { UserConnection } from '../stores/auth';

export interface DMProfileUser {
    id: string;
    username: string;
    tag: string;
    avatarUrl: string | null;
    status: string;
    createdAt: string;
    bio: string | null;
    bannerUrl: string | null;
    bannerColor: string | null;
    accentColor: string | null;
    pronouns: string | null;
    customStatus: string | null;
    connections: UserConnection[];
}

export interface DMProfileExtra {
    user: DMProfileUser;
    mutualFriends: Array<{ id: string; username: string; tag: string; avatarUrl: string | null; status: string }>;
    mutualCommunities: Array<{ id: string; name: string; iconUrl: string | null }>;
}

// Bounded LRU: entries hold arrays (mutual friends/communities) and one is
// kept per user ever viewed, so without a cap the persisted blob grows for
// the lifetime of the install. Map insertion order encodes recency: a hit
// re-inserts the key at the end, the first key is the eviction candidate.
const MAX_ENTRIES = 30;

// Cache a nivel de módulo (sobrevive a que DMUserCard se desmonte al cerrar el
// DM) para que reabrir un DM ya visitado muestre su info al instante en vez de
// repetir las 3 llamadas de red cada vez. Stale-while-revalidate, igual patrón
// que messageCache en stores/chat.ts. Hidratado desde localStorage para que
// esto también sea instantáneo tras reiniciar la app, no solo en la sesión.
const cache = reactive(new Map<string, DMProfileExtra>(
    (hydrateCache<Array<[string, DMProfileExtra]>>(DM_PROFILE_CACHE_KEY, 1) ?? []).slice(-MAX_ENTRIES)
));
const loading = reactive(new Set<string>());
// In-flight request per user: repeated loads (card toggled, user re-selected)
// share the same promise instead of firing the request again.
const inFlight = new Map<string, Promise<void>>();

// Write-through: son payloads chicos y poco frecuentes (uno por usuario visto,
// no por mensaje), a diferencia de messageCache no hace falta debounce.
const persist = () => persistCache(DM_PROFILE_CACHE_KEY, 1, Array.from(cache.entries()));

const touch = (userId: string, value: DMProfileExtra) => {
    cache.delete(userId);
    cache.set(userId, value);
    while (cache.size > MAX_ENTRIES) {
        const oldest = cache.keys().next().value;
        if (oldest === undefined) break;
        cache.delete(oldest);
    }
};

// Perfil + ambos "en común" en 1 sola llamada — evita 2 round-trips de red
// extra (cada uno paga el mismo costo fijo de latencia).
const doFetchExtra = async (userId: string): Promise<void> => {
    loading.add(userId);
    try {
        const { data } = await api.get(`/users/${userId}/profile-card`);
        touch(userId, {
            user: data.user,
            mutualFriends: data.mutualFriends ?? [],
            mutualCommunities: data.mutualCommunities ?? [],
        });
        persist();
    } catch (error) {
        console.error('[DM_PROFILE_CACHE] Error cargando datos del usuario:', error);
    } finally {
        loading.delete(userId);
    }
};

const fetchExtra = (userId: string): Promise<void> => {
    const existing = inFlight.get(userId);
    if (existing) return existing;
    const p = doFetchExtra(userId).finally(() => {
        inFlight.delete(userId);
    });
    inFlight.set(userId, p);
    return p;
};

// Sirve la entrada cacheada de inmediato si existe (y revalida en segundo
// plano); en un cache-miss dispara el fetch. Llamar en mount y en cada cambio
// de usuario — es seguro llamarla repetidas veces para el mismo id.
export const loadDMProfileExtra = (userId: string): void => {
    void fetchExtra(userId);
};

export const getDMProfileExtra = (userId: string): DMProfileExtra | null => cache.get(userId) ?? null;

// "Cargando" solo cuando todavía no hay nada que mostrar para este usuario —
// una revalidación en segundo plano de una entrada ya cacheada no cuenta.
export const isDMProfileExtraLoading = (userId: string): boolean => loading.has(userId) && !cache.has(userId);

// Drop every cached profile, memory and persisted (logout / account switch).
export const clearDMProfileCache = (): void => {
    cache.clear();
    loading.clear();
    inFlight.clear();
    clearPersistedCache(DM_PROFILE_CACHE_KEY);
};
