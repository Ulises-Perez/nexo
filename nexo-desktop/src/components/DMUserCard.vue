<template>
  <div class="h-full overflow-y-auto flex flex-col">
    <!-- Banner, a todo el ancho del panel -->
    <div class="h-24 relative flex-shrink-0" :style="{ background: bannerStyle }">
      <div class="absolute inset-0 bg-gradient-to-t from-app-sidebar via-app-sidebar/10 to-transparent"></div>
      <button
        type="button"
        class="absolute top-2 right-2 z-10 w-7 h-7 flex items-center justify-center rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors"
        title="Cerrar"
        aria-label="Cerrar"
        @click="setInspectorOpen(false)"
      >
        <IconClose class="h-3.5 w-3.5" />
      </button>
    </div>

    <!-- Avatar con anillo, solapando el banner -->
    <div class="px-4 -mt-9 relative z-10">
      <div class="inline-block rounded-full p-[5px] bg-app-sidebar">
        <UserAvatar
          :username="displayUser.username"
          :avatarUrl="displayUser.avatarUrl"
          :status="displayUser.status"
          size="lg"
          :showStatus="true"
          statusBorderColor="#1a1715"
        />
      </div>
    </div>

    <!-- Identidad -->
    <div class="px-4 mt-2.5">
      <h4 class="text-[16px] font-bold truncate leading-tight" :style="nameStyle">{{ displayUser.username }}</h4>
      <p class="text-[12px] text-app-textMuted flex items-center">
        <span class="min-w-0 truncate">{{ displayUser.username }}<span class="font-mono">#{{ props.user.tag }}</span></span>
      </p>
      <p v-if="customStatus" class="text-[12.5px] text-app-textSecondary truncate mt-0.5">{{ customStatus }}</p>
      <p v-if="pronouns" class="text-[11.5px] text-app-textMuted truncate mt-0.5">{{ pronouns }}</p>
    </div>

    <div class="h-px bg-white/[0.06] mx-4 my-3.5"></div>

    <!-- Estado -->
    <div class="px-4 flex items-center gap-2 text-[12px] text-app-textSecondary">
      <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" :class="displayUser.status === 'online' ? 'bg-emerald-400' : 'bg-app-textMuted'"></span>
      <span class="font-medium">{{ displayUser.status === 'online' ? 'En línea' : 'Desconectado' }}</span>
    </div>

    <!-- Bio -->
    <template v-if="bio">
      <div class="h-px bg-white/[0.06] mx-4 my-3.5"></div>
      <div class="px-4">
        <p class="text-[10px] font-mono uppercase tracking-widest text-app-textMuted mb-1.5">Bio</p>
        <p class="text-[12.5px] text-app-textSecondary whitespace-pre-wrap break-words leading-relaxed">{{ bio }}</p>
      </div>
    </template>

    <div class="h-px bg-white/[0.06] mx-4 my-3.5"></div>

    <!-- Miembro desde -->
    <div class="px-4 flex items-center gap-2.5 text-app-textMuted">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      <span class="text-[12.5px] text-app-textSecondary truncate">Miembro desde {{ memberSince }}</span>
    </div>

    <div class="h-px bg-white/[0.06] mx-4 my-3.5"></div>

    <!-- Servidores / amigos en común -->
    <div v-for="section in mutualSections" :key="props.user.id + section.label" class="px-2.5">
      <div v-if="isLoadingExtra" class="h-8 mx-1.5 rounded-custom bg-white/[0.03] animate-pulse"></div>
      <details v-else class="mutual-section">
        <summary
          class="w-full flex items-center justify-between px-1.5 py-2 rounded-custom transition-colors list-none"
          :class="section.list.length > 0 ? 'cursor-pointer hover:bg-white/[0.04]' : 'cursor-default'"
        >
          <span class="text-[11.5px] font-semibold text-app-textSecondary">
            {{ section.list.length > 0 ? `${section.label} — ${section.list.length}` : `Sin ${section.label.toLowerCase()}` }}
          </span>
          <svg
            v-if="section.list.length > 0"
            xmlns="http://www.w3.org/2000/svg"
            class="h-4 w-4 text-app-textMuted transition-transform"
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        </summary>
        <div v-if="section.list.length > 0" class="pb-1 flex flex-col gap-1">
          <template v-if="section.kind === 'communities'">
            <div
              v-for="c in (section.list as DMProfileExtra['mutualCommunities'])"
              :key="c.id"
              class="flex items-center gap-2.5 px-1.5 py-1.5 rounded-custom hover:bg-white/[0.04] transition-colors"
            >
              <div class="w-7 h-7 rounded-custom overflow-hidden flex-shrink-0 bg-black/30 flex items-center justify-center">
                <img v-if="c.iconUrl" :src="c.iconUrl" :alt="c.name" class="w-full h-full object-cover" />
                <span v-else class="text-[12px] font-bold text-app-textMuted">{{ c.name.charAt(0).toUpperCase() }}</span>
              </div>
              <span class="text-[12.5px] text-app-textSecondary truncate">{{ c.name }}</span>
            </div>
          </template>
          <template v-else>
            <button
              v-for="f in (section.list as DMProfileExtra['mutualFriends'])"
              :key="f.id"
              @click="profileStore.open(f.id)"
              class="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-custom hover:bg-white/[0.04] transition-colors text-left focus-visible:ring-2 focus-visible:ring-app-accent/60"
            >
              <UserAvatar :username="f.username" :avatarUrl="f.avatarUrl" :status="f.status" size="xs" :showStatus="true" />
              <span class="text-[12.5px] text-app-textSecondary truncate">{{ f.username }}</span>
            </button>
          </template>
        </div>
      </details>
    </div>

    <div class="flex-1 min-h-3"></div>

    <!-- Acción: ver perfil completo -->
    <div class="px-4 mt-1 mb-4">
      <button
        @click="openProfile"
        class="w-full flex items-center justify-center gap-2 bg-app-accent hover:bg-app-accentHover text-white text-[12.5px] font-semibold py-2.5 rounded-custom transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-app-accent/60"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
        Ver perfil completo
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { useUserProfileStore } from '../stores/userProfile';
import { useChatStore } from '../stores/chat';
import type { DMFriend } from '../stores/chat';
import { useUserBanner } from '../composables/useUserBanner';
import { useReadableAccent } from '../composables/useReadableAccent';
import { loadDMProfileExtra, getDMProfileExtra, isDMProfileExtraLoading } from '../composables/dmProfileCache';
import type { DMProfileExtra } from '../composables/dmProfileCache';
import { formatLongDate } from '../composables/messageFormat';
import { useInspectorState } from '../composables/inspector';
import UserAvatar from './UserAvatar.vue';
import IconClose from './ui/IconClose.vue';

const props = defineProps<{
  user: DMFriend;
}>();

const profileStore = useUserProfileStore();
const chatStore = useChatStore();
const { setInspectorOpen } = useInspectorState();

// El DM activo del store recibe parches en vivo (user_updated). Si coincide con
// este usuario, sus campos enriquecidos tienen prioridad para refrescar al vuelo.
const liveUser = computed<DMFriend | null>(() =>
  chatStore.activeDMUser?.id === props.user.id ? chatStore.activeDMUser : null
);

const displayUser = computed<DMFriend>(() => liveUser.value ?? props.user);

// bio/banner/pronouns/etc. no vienen en la lista de conversaciones — se piden
// aparte (cacheados por usuario, ver dmProfileCache) y llegan más tarde.
const extra = computed(() => getDMProfileExtra(props.user.id));
const isLoadingExtra = computed(() => isDMProfileExtraLoading(props.user.id));
const mutualFriends = computed(() => extra.value?.mutualFriends ?? []);
const mutualCommunities = computed(() => extra.value?.mutualCommunities ?? []);
const mutualSections = computed(() => [
  { label: 'Servidores en común', kind: 'communities' as const, list: mutualCommunities.value },
  { label: 'Amigos en común', kind: 'friends' as const, list: mutualFriends.value },
]);

// Pick the SOURCE first (live store if it matches this user, else the cached
// extra payload), THEN read the field — so a live `null` (user cleared the
// field) correctly overrides a stale cached value instead of falling through.
const richFields = computed(() => {
  if (liveUser.value) return liveUser.value;
  if (extra.value) return extra.value.user;
  return null;
});

const bio = computed(() => richFields.value?.bio ?? null);
const pronouns = computed(() => richFields.value?.pronouns ?? null);
const customStatus = computed(() => richFields.value?.customStatus ?? null);
const accentColor = computed(() => richFields.value?.accentColor ?? null);

// Acento legible: cae a blanco si el contraste contra la tarjeta es bajo.
const { nameStyle } = useReadableAccent(accentColor);

const memberSince = computed(() => {
  if (!extra.value?.user.createdAt) return '—';
  return formatLongDate(extra.value.user.createdAt);
});

// Banner resuelto vía composable compartido (imagen > color > degradado).
// Usa la misma fuente que los demás campos para que un null en vivo (banner
// quitado) anule el valor obtenido en lugar de caer en él.
const { bannerStyle } = useUserBanner(() => ({
  bannerUrl: richFields.value?.bannerUrl ?? null,
  bannerColor: richFields.value?.bannerColor ?? null,
  username: displayUser.value.username,
}));

const openProfile = () => {
  profileStore.open(props.user.id);
};

// Carga inicial + recarga cuando cambia el usuario del DM.
watch(() => props.user.id, (id) => loadDMProfileExtra(id), { immediate: true });
</script>

<style scoped>
.mutual-section summary::-webkit-details-marker {
  display: none;
}

.mutual-section[open] summary svg {
  transform: rotate(90deg);
}
</style>
