<template>
  <div class="h-full flex flex-col">
    <!-- Header + filter -->
    <div class="p-3 hairline-b space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-[11px] font-mono uppercase tracking-wider text-app-textMuted">Miembros</span>
        <button
          type="button"
          class="w-6 h-6 flex items-center justify-center rounded-custom text-app-textSecondary hover:text-white hover:bg-white/[0.06] transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
          title="Cerrar"
          aria-label="Cerrar"
          @click="setInspectorOpen(false)"
        >
          <IconClose class="h-3.5 w-3.5" />
        </button>
      </div>
      <div class="relative">
        <input
          v-model="filterQuery"
          type="text"
          placeholder="Filtrar miembros…"
          class="w-full h-7 pl-7 pr-2 rounded-custom bg-black/30 border border-white/10 text-[11.5px] text-white placeholder:text-app-textMuted focus:outline-none focus:border-white/20"
        />
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3 text-app-textMuted absolute left-2.5 top-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
    </div>

    <div v-if="isLoading" class="flex justify-center py-8">
      <div class="w-6 h-6 border-2 border-app-accent border-t-transparent rounded-full animate-spin"></div>
    </div>

    <!-- Groups -->
    <div v-else class="flex-1 overflow-y-auto p-2 space-y-4">
      <div v-for="group in groups" :key="group.title" v-show="group.list.length > 0">
        <div class="px-2 pb-1.5">
          <span class="text-[10px] font-mono uppercase tracking-wider text-app-textMuted">{{ group.title }} — {{ group.list.length }}</span>
        </div>
        <div class="space-y-0.5" :class="{ 'opacity-60 hover:opacity-100 transition-opacity': group.dim }">
          <div
            v-for="member in group.list"
            :key="member.id"
            @click="profileStore.open(member.userId, communityId)"
            class="flex items-center gap-2.5 px-2 py-1.5 rounded-custom hover:bg-white/[0.04] cursor-pointer transition-colors"
          >
            <div class="relative shrink-0" :class="{ grayscale: group.dim }">
              <UserAvatar :username="member.user.username" :avatarUrl="member.user.avatarUrl" size="xs" :showStatus="false" />
              <span
                class="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ring-1 ring-app-sidebar"
                :class="member.user.status === 'online' ? 'bg-emerald-500' : 'bg-app-textMuted'"
              />
            </div>
            <div class="flex flex-col min-w-0">
              <span
                class="text-[12px] font-medium truncate flex items-center gap-1"
                :style="{ color: nameColor(member, group.dim) }"
              >
                {{ member.user.username }}
                <span v-if="member.isOwner" class="text-[10px]" title="Dueño">👑</span>
              </span>
              <span v-if="topRole(member)" class="text-[9.5px] font-mono truncate" :style="{ color: topRole(member)!.color! }">{{ topRole(member)!.name }}</span>
            </div>
          </div>
          <p v-if="group.list.length === 0" class="px-2 text-[11.5px] text-app-textMuted">Nadie coincide con el filtro.</p>
        </div>
      </div>
      <p v-if="filterQuery && groups.every(g => g.list.length === 0)" class="px-2 text-[11.5px] text-app-textMuted">Nadie coincide con "{{ filterQuery }}".</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useCommunityStore } from '../stores/community';
import type { CommunityMember } from '../stores/community';
import { useUserProfileStore } from '../stores/userProfile';
import { useInspectorState } from '../composables/inspector';
import UserAvatar from './UserAvatar.vue';
import IconClose from './ui/IconClose.vue';

const { communityId } = defineProps<{
  communityId: string;
}>();

// Fuente única: los miembros de la comunidad activa viven en el store
// (se cargan al cambiar de comunidad y se parchean con user_updated/community_updated)
const communityStore = useCommunityStore();
const profileStore = useUserProfileStore();
const { setInspectorOpen } = useInspectorState();

const filterQuery = ref('');

const isLoading = computed(() => communityStore.activeMembers.length === 0 && communityStore.isActiveMembersLoading);

const filteredMembers = computed(() => {
  const q = filterQuery.value.trim().toLowerCase();
  if (!q) return communityStore.activeMembers;
  return communityStore.activeMembers.filter(m => m.user.username.toLowerCase().includes(q));
});

const groups = computed(() => [
  { title: 'En línea', list: filteredMembers.value.filter(m => m.user.status === 'online'), dim: false },
  { title: 'Desconectados', list: filteredMembers.value.filter(m => m.user.status !== 'online'), dim: true },
]);

// Highest-position role with a color — same rule as usernameColor everywhere else.
const topRole = (member: CommunityMember) => member.roles.find(r => r.color) ?? null;

const nameColor = (member: CommunityMember, dim: boolean): string =>
  communityStore.getMemberRoleColor(member.userId) ?? (dim ? '#d4d4d8' : '#ffffff');
</script>
