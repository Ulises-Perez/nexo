import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import axios from 'axios';
import api from '../api/axios';
import router from '../router';
import { resetSessionState } from '../composables/useSessionReset';
import { hydrateCache, persistCache, clearPersistedCache, NEXO_CACHE_ME_KEY } from '../composables/persistedCache';

export interface UserConnection {
    id: string;
    platform: string;
    name: string;
    url: string | null;
}

export interface User {
    id: string;
    username: string;
    tag: string;
    avatarUrl: string | null;
    status: string;
    createdAt: string;
    // Rich profile fields (all optional — populated by the richer backend).
    bio?: string | null;
    bannerUrl?: string | null;
    bannerColor?: string | null;
    accentColor?: string | null;
    pronouns?: string | null;
    customStatus?: string | null;
    connections?: UserConnection[];
    // Private, /users/me only — untrusted until run through
    // sanitizeScreenShareOptions(), hence `unknown` rather than a typed shape.
    screenSharePrefs?: unknown;
    // Only present on /users/me.
    email?: string;
}

export const useAuthStore = defineStore('auth', () => {
    const token = ref<string | null>(localStorage.getItem('nexo_token') || null);
    // The /users/me response is assigned wholesale, so every field of `User`
    // (including the rich profile fields) is already mapped here. Seeded from
    // the persisted cache (token-scoped) so the avatar/username paint at t≈0
    // instead of waiting for the first /users/me round-trip.
    const user = ref<User | null>(token.value ? hydrateCache<User>(NEXO_CACHE_ME_KEY, 1) : null);

    // Every wholesale `user.value =`/`authStore.user =` assignment (fetchUser,
    // login via fetchUser, UserSettingsModal's profile save) re-persists here —
    // one watcher instead of a call at each site.
    // `deep` so in-place socket patches (status, avatar) are persisted too.
    watch(user, (u) => {
        if (u) persistCache(NEXO_CACHE_ME_KEY, 1, u);
    }, { deep: true });

    const setToken = (newToken: string) => {
        token.value = newToken;
        localStorage.setItem('nexo_token', newToken);
    };

    const removeToken = () => {
        token.value = null;
        user.value = null;
        localStorage.removeItem('nexo_token');
        clearPersistedCache(NEXO_CACHE_ME_KEY);
    };

    // Full logout: wipes every per-user store/cache (resetSessionState — this
    // is what actually clears the persisted message/DM-profile/community-
    // members caches, so no data from this user survives for the next login
    // on the same machine) and then the auth token itself.
    const logout = () => {
        resetSessionState();
        removeToken();
    };

    const fetchUser = async () => {
        if (!token.value) return;
        try {
            const response = await api.get('/users/me');
            if (!token.value) return; // logged out while in flight
            user.value = response.data;
        } catch (error) {
            // A 401 is already handled by the axios interceptor (logout +
            // redirect). A 404 means the token's user no longer exists, so the
            // session is dead too. Anything else (offline, timeout, 5xx) must
            // keep the cached session so the app stays usable from local data.
            console.error('Error fetching user', error);
            if (axios.isAxiosError(error) && error.response?.status === 404) {
                logout();
                router.push('/login');
            }
        }
    };

    // Only the API can say "wrong credentials". A network failure, a timeout or
    // a 5xx gateway response must not be reported as one: naming the real
    // problem is the difference between "my password is wrong" and "the server
    // is not answering". The fallback stays for a 4xx the API answered with no
    // body of its own.
    const describeAuthError = (error: any, fallback: string): string => {
        if (!error?.response) {
            return 'No se pudo conectar con el servidor de Nexo. Revisá tu conexión o que la API esté en línea.';
        }
        const serverMessage = error.response.data?.error;
        if (typeof serverMessage === 'string' && serverMessage.trim()) return serverMessage;
        if (error.response.status === 429) return 'Demasiados intentos seguidos. Esperá unos segundos y volvé a intentar.';
        if (error.response.status >= 500) return 'El servidor de Nexo falló al responder. Probá de nuevo en unos segundos.';
        return fallback;
    };

    // Logs in, stores the token and hydrates `user` — exactly what
    // Login.vue's handleLogin used to do inline.
    const login = async (email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> => {
        try {
            const response = await api.post('/auth/login', { email, password });
            setToken(response.data.token);
            await fetchUser();
            return { ok: true };
        } catch (error: any) {
            return { ok: false, error: describeAuthError(error, 'No se pudo iniciar sesión con esas credenciales.') };
        }
    };

    // Registers then auto-logs in — same two-step flow Register.vue used to do inline.
    const register = async (data: { username: string; email: string; password: string }): Promise<{ ok: true } | { ok: false; error: string }> => {
        try {
            await api.post('/auth/register', data);
            return login(data.email, data.password);
        } catch (error: any) {
            return { ok: false, error: describeAuthError(error, 'No se pudo crear la cuenta con esos datos.') };
        }
    };

    return { token, user, setToken, removeToken, logout, fetchUser, login, register };
});
