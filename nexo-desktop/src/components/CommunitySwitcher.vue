<template>
  <div class="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden" @keydown="onPanelKeydown">
    <!-- Overview: one list, one decision — which community to open. -->
    <div
      v-if="!isFocused"
      class="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden px-2 py-2"
      role="listbox"
      aria-label="Elegí una comunidad"
    >
      <p v-if="!communityStore.communities.length" class="px-3 py-10 text-center text-[13px] text-app-textMuted">
        Todavía no estás en ninguna comunidad.
      </p>

      <TransitionGroup name="community-reorder" tag="div" class="space-y-1">
        <SwitcherRow
          v-for="row in visibleRows"
          :key="row.community.id"
          :id="`switcher-row-${row.community.id}`"
          glyph="avatar"
          :label="row.community.name"
          :avatar-url="row.community.iconUrl"
          :active="row.community.id === communityStore.activeCommunityId"
          :highlighted="false"
          :show-active-check="true"
          pinnable
          :pinned="isPinned(row.community.id)"
          :unread="communityStore.getCommunityUnread(row.community.id)"
          :shortcut-hint="row.shortcutHint"
          @select="selectRow(row.community)"
          @toggle-pin="togglePin(row.community.id)"
        />
      </TransitionGroup>
    </div>

    <!-- Focused: one community, its header, its channels. No second list. -->
    <div v-else class="flex-1 flex flex-col min-h-0 min-w-0">
      <div class="flex items-center gap-2.5 px-3 py-2.5 hairline-b shrink-0">
        <button
          type="button"
          class="flex items-center gap-2.5 min-w-0 flex-1 -mx-1.5 px-1.5 py-1 rounded-custom hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
          title="Cambiar de comunidad"
          @click="resetView"
        >
          <UserAvatar
            :username="focusedCommunity?.name || ''"
            :avatarUrl="focusedCommunity?.iconUrl"
            size="xs"
            :showStatus="false"
          />
          <span class="min-w-0 flex-1 truncate text-left text-[13px] font-medium text-app-textPrimary">{{ focusedCommunity?.name }}</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 shrink-0 text-app-textMuted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
          </svg>
        </button>
        <slot v-if="focusedCommunity" name="focused-actions" :community="focusedCommunity" />
      </div>

      <div :key="focusedCommunityId" class="sidebar-enter flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2 py-2">
        <ChannelList
          v-if="focusedCommunity"
          :categories="focusedCommunity.categories"
          :active-channel-id="communityStore.activeChannelId"
          :community-id="focusedCommunity.id"
          @select-channel="selectChannel"
          @create-channel="onCreateChannel(focusedCommunity.id, $event)"
        />
      </div>
    </div>

    <div v-if="!isFocused" class="p-2 hairline-t bg-black/40 flex items-stretch gap-1.5 shrink-0">
      <button
        type="button"
        class="flex-1 min-h-7 px-1.5 py-1 rounded-custom hairline-t hairline-r hairline-b hairline-l hover:bg-white/[0.06] text-[10.5px] leading-tight font-medium text-app-textSecondary hover:text-white flex flex-col items-center justify-center gap-0.5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        @click="emit('create-community')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3 text-app-textMuted shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>Nueva comunidad</span>
      </button>
      <button
        type="button"
        class="flex-1 min-h-7 px-1.5 py-1 rounded-custom hairline-t hairline-r hairline-b hairline-l hover:bg-white/[0.06] text-[10.5px] leading-tight font-medium text-app-textSecondary hover:text-white flex flex-col items-center justify-center gap-0.5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
        @click="onJoinClick"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3 text-app-textMuted shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>Unirse con invitación</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useCommunityStore, type Community } from '../stores/community';
import { useCommunitySwitcherState, promptJoinByInvite } from '../composables/communitySwitcher';
import SwitcherRow from './SwitcherRow.vue';
import UserAvatar from './UserAvatar.vue';
import ChannelList from './ChannelList.vue';

const props = defineProps<{
  resetKey: number;
  // Picker mode: the same community list without the internal focused state —
  // used inside the sidebar's workspace-switcher popover, where choosing a
  // community should close the panel instead of taking it over.
  picker?: boolean;
}>();

const emit = defineEmits<{
  (e: 'create-community'): void;
  (e: 'select-community', communityId: string): void;
  (e: 'select-channel', channelId: string): void;
  (e: 'create-channel', payload: { communityId: string; categoryId: string }): void;
  (e: 'focused-community-change', communityId: string): void;
}>();

defineSlots<{
  'focused-actions'(props: { community: Community }): unknown;
}>();

const communityStore = useCommunityStore();
const { pinnedIds, recentIds, isPinned, togglePin, noteRecent } = useCommunitySwitcherState();

const viewMode = ref<'overview' | 'focused'>('overview');
const focusedCommunityId = ref('');
const lastFocusedCommunityId = ref(recentIds.value[0] ?? '');

interface Row {
  community: Community;
  shortcutHint?: string;
}

const isPicker = computed(() => !!props.picker);
const isFocused = computed(() => !isPicker.value && viewMode.value === 'focused' && !!focusedCommunityId.value);

const shortcutHintFor = (index: number): string | undefined => {
  if (index >= 3) return undefined;
  const isMac = navigator.platform.toLowerCase().includes('mac');
  return `${isMac ? '⌘' : 'Ctrl+'}${index + 1}`;
};

const visibleRows = computed<Row[]>(() => {
  const communities = communityStore.communities;
  const known = new Set(communities.map(community => community.id));
  const pinned = pinnedIds.value.filter(id => known.has(id));
  const recent = recentIds.value.filter(id => known.has(id) && !pinned.includes(id));
  const rest = communities
    .map(community => community.id)
    .filter(id => !pinned.includes(id) && !recent.includes(id));
  const preferredId = isFocused.value ? focusedCommunityId.value : lastFocusedCommunityId.value;
  const orderedIds = [preferredId, ...pinned, ...recent, ...rest].filter((id, index, ids) => id && ids.indexOf(id) === index);
  const pinnedIndex = new Map(pinned.map((id, index) => [id, index]));

  const visibleIds = isFocused.value
    ? orderedIds.filter(id => id === focusedCommunityId.value)
    : orderedIds;

  return visibleIds
    .map(id => communities.find(community => community.id === id))
    .filter((community): community is Community => !!community)
    .map(community => ({
      community,
      shortcutHint: pinnedIndex.has(community.id) ? shortcutHintFor(pinnedIndex.get(community.id)!) : undefined,
    }));
});

// In focused mode `visibleRows` holds exactly the focused community, so the
// header reads it from there instead of doing a second lookup.
const focusedCommunity = computed<Community | undefined>(() => visibleRows.value[0]?.community);

const resetView = () => {
  viewMode.value = 'overview';
  focusedCommunityId.value = '';
};

watch(() => props.resetKey, resetView);
watch([viewMode, focusedCommunityId], () => {
  emit('focused-community-change', isFocused.value ? focusedCommunityId.value : '');
}, { immediate: true });
watch(() => communityStore.communities.map(community => community.id), (ids) => {
  if (focusedCommunityId.value && !ids.includes(focusedCommunityId.value)) resetView();
  if (lastFocusedCommunityId.value && !ids.includes(lastFocusedCommunityId.value)) {
    lastFocusedCommunityId.value = ids[0] ?? '';
  }
});
watch(recentIds, (ids) => {
  if (!lastFocusedCommunityId.value && ids[0]) lastFocusedCommunityId.value = ids[0];
});

const selectRow = (community: Community) => {
  lastFocusedCommunityId.value = community.id;
  noteRecent(community.id);
  emit('select-community', community.id);
  if (isPicker.value) return;
  focusedCommunityId.value = community.id;
  viewMode.value = 'focused';
};

const selectChannel = (channelId: string) => {
  emit('select-channel', channelId);
};

const onCreateChannel = (communityId: string, categoryId: string) => {
  emit('create-channel', { communityId, categoryId });
};

const onPanelKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isFocused.value) {
    resetView();
    event.preventDefault();
  }
};

const onJoinClick = async () => {
  const communityId = await promptJoinByInvite();
  if (communityId) {
    lastFocusedCommunityId.value = communityId;
    focusedCommunityId.value = communityId;
    viewMode.value = 'focused';
    emit('select-community', communityId);
  }
};
</script>

<style scoped>
/* The overview list still reorders smoothly when a community is pinned. */
.community-reorder-move,
.community-reorder-enter-active,
.community-reorder-leave-active {
  transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms cubic-bezier(0.16, 1, 0.3, 1);
}

.community-reorder-enter-from,
.community-reorder-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.community-reorder-leave-active {
  position: absolute;
}

/* One authored moment: the channel tree settles in when the community changes.
   The container is keyed by community id, so switching replays it. */
@keyframes sidebar-enter {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.sidebar-enter {
  animation: sidebar-enter 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .community-reorder-move,
  .community-reorder-enter-active,
  .community-reorder-leave-active,
  .sidebar-enter {
    transition-duration: 0.001ms !important;
    animation-duration: 0.001ms !important;
  }
}
</style>
