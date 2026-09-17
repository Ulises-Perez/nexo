<template>
  <aside class="w-60 bg-[#1a1b1e] border-l border-white/[0.04] flex-shrink-0 overflow-y-auto custom-scrollbar py-4 px-2">
    <div v-if="isLoading" class="flex justify-center py-8">
      <div class="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
    </div>

    <template v-else>
      <div
        v-for="group in [
          { title: 'En línea', list: onlineMembers, dim: false },
          { title: 'Desconectados', list: offlineMembers, dim: true },
        ]"
        :key="group.title"
        class="mb-4"
      >
        <template v-if="group.list.length > 0">
          <h4 class="text-[11px] font-bold text-gray-500 uppercase tracking-widest px-2 mb-2">
            {{ group.title }} — {{ group.list.length }}
          </h4>
          <div
            v-for="member in group.list"
            :key="member.id"
            @click="profileStore.open(member.userId, communityId)"
            class="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer"
            :class="{ 'opacity-40': group.dim }"
          >
            <UserAvatar
              :username="member.user.username"
              :avatarUrl="member.user.avatarUrl"
              :status="member.user.status"
              size="sm"
              :showStatus="!group.dim"
            />
            <div class="min-w-0">
              <p class="text-[13px] font-semibold truncate" :style="{ color: communityStore.getMemberRoleColor(member.userId) ?? '#dbdee1' }">
                {{ member.user.username }}
                <span v-if="member.isOwner" class="text-[10px]" title="Dueño">👑</span>
              </p>
            </div>
          </div>
        </template>
      </div>
    </template>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useCommunityStore } from '../stores/community';
import { useUserProfileStore } from '../stores/userProfile';
import UserAvatar from './UserAvatar.vue';

defineProps<{
  communityId: string;
}>();

// Fuente única: los miembros de la comunidad activa viven en el store
// (se cargan al cambiar de comunidad y se parchean con user_updated/community_updated)
const communityStore = useCommunityStore();
const profileStore = useUserProfileStore();

const isLoading = computed(() => communityStore.activeMembers.length === 0 && communityStore.isActiveMembersLoading);

const onlineMembers = computed(() => communityStore.activeMembers.filter(m => m.user.status === 'online'));
const offlineMembers = computed(() => communityStore.activeMembers.filter(m => m.user.status !== 'online'));
</script>
