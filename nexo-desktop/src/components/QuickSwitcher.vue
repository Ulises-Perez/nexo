<template>
  <BaseModal
    :show="show"
    width="560px"
    placement="top"
    panel-class="bg-app-elevated rounded-custom hairline-t hairline-r hairline-b hairline-l flex flex-col max-h-[70vh] overflow-hidden"
    @close="close"
  >
    <div class="flex flex-col min-h-0" @keydown="onKeydown">
      <div class="p-3 hairline-b shrink-0">
        <div class="relative flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-app-textMuted absolute left-3 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" stroke-linecap="round" />
          </svg>
          <input
            ref="searchInputEl"
            v-model="query"
            type="text"
            placeholder="Buscar comunidades, canales, mensajes y amigos…"
            class="w-full h-9 pl-9 pr-12 rounded-custom bg-white/[0.04] border border-white/10 text-[13px] text-white placeholder:text-app-textMuted focus:outline-none focus:border-app-accent/60 transition-colors"
          />
          <span class="absolute right-3 text-[10px] font-mono text-app-textMuted bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">ESC</span>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-2 space-y-3 min-h-[120px]" role="listbox" aria-label="Resultados">
        <section v-for="group in visibleGroups" :key="group.key">
          <div class="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-app-textMuted">{{ group.label }}</div>
          <div class="space-y-0.5 mt-0.5">
            <SwitcherRow
              v-for="row in group.rows"
              :key="row.id"
              :id="`quick-switcher-row-${row.id}`"
              :glyph="row.glyph"
              :label="row.label"
              :avatar-url="row.avatarUrl"
              :status="row.status"
              :show-status="row.showStatus"
              :active="false"
              :highlighted="visibleRows[highlightIndex]?.id === row.id"
              @select="row.select()"
              @hover="highlightIndex = visibleRows.findIndex(r => r.id === row.id)"
            />
          </div>
        </section>

        <p v-if="!visibleRows.length" class="px-2 py-6 text-center text-[12px] text-app-textMuted">Sin resultados.</p>
      </div>

      <div v-if="!query.trim()" class="p-2.5 hairline-t bg-black/20 flex items-center justify-center gap-2 text-[11px] text-app-textMuted shrink-0">
        <span>Abrí el buscador en cualquier momento con</span>
        <kbd class="font-mono text-[10px] text-app-textMuted bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">{{ shortcutHint }}</kbd>
      </div>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { useCommunityStore } from '../stores/community';
import { useChatStore } from '../stores/chat';
import { useFriendsStore } from '../stores/friends';
import type { DMFriend } from '../stores/chat/types';
import { useCommunitySwitcherState } from '../composables/communitySwitcher';
import BaseModal from './ui/BaseModal.vue';
import SwitcherRow from './SwitcherRow.vue';

interface Row {
  id: string;
  label: string;
  glyph: 'avatar' | 'initials' | 'hash' | 'speaker';
  avatarUrl?: string | null;
  status?: string;
  showStatus?: boolean;
  select: () => void;
}
interface Group { key: string; label: string; rows: Row[] }

const props = defineProps<{ show: boolean }>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'select-community', communityId: string): void;
  (e: 'select-channel', payload: { communityId: string; channelId: string }): void;
}>();

const communityStore = useCommunityStore();
const chatStore = useChatStore();
const friendsStore = useFriendsStore();
const { recentIds } = useCommunitySwitcherState();

const query = ref('');
const highlightIndex = ref(0);
const searchInputEl = ref<HTMLInputElement | null>(null);

// macOS shows the command glyph, everything else (Windows/Linux) shows Ctrl.
const isMac = navigator.platform.toLowerCase().includes('mac');
const shortcutHint = computed(() => (isMac ? '⌘K' : 'Ctrl+K'));

const close = () => emit('close');

const selectCommunity = (communityId: string) => {
  close();
  emit('select-community', communityId);
};

const selectChannel = (communityId: string, channelId: string) => {
  close();
  emit('select-channel', { communityId, channelId });
};

const selectDM = (friend: DMFriend) => {
  close();
  void chatStore.openDM(friend);
};

// Subsequence/substring fuzzy match: a direct substring hit always matches;
// otherwise every query character must appear, in order, somewhere in text.
const fuzzyMatch = (q: string, text: string): boolean => {
  const needle = q.toLowerCase();
  const haystack = text.toLowerCase();
  if (haystack.includes(needle)) return true;
  let ni = 0;
  for (let i = 0; i < haystack.length && ni < needle.length; i++) {
    if (haystack[i] === needle[ni]) ni++;
  }
  return ni === needle.length;
};

const communityRows = computed<Row[]>(() =>
  communityStore.communities.map(c => ({
    id: `community-${c.id}`,
    label: c.name,
    glyph: 'avatar',
    avatarUrl: c.iconUrl,
    select: () => selectCommunity(c.id),
  }))
);

// Channels of the active community only — the task scopes this to "channels
// of the active community", not every channel across every community.
const channelRows = computed<Row[]>(() => {
  const active = communityStore.communities.find(c => c.id === communityStore.activeCommunityId);
  if (!active) return [];
  return active.categories.flatMap(cat =>
    cat.channels.map(ch => ({
      id: `channel-${ch.id}`,
      label: ch.name,
      glyph: (ch.type === 'voice' ? 'speaker' : 'hash') as Row['glyph'],
      select: () => selectChannel(active.id, ch.id),
    }))
  );
});

const dmRows = computed<Row[]>(() =>
  chatStore.conversations.map(conv => ({
    id: `dm-${conv.friend.id}`,
    label: conv.friend.username,
    glyph: 'avatar',
    avatarUrl: conv.friend.avatarUrl,
    status: conv.friend.status,
    showStatus: true,
    select: () => selectDM(conv.friend),
  }))
);

// Friends with no open DM conversation yet.
const friendRows = computed<Row[]>(() => {
  const withConvo = new Set(chatStore.conversations.map(c => c.friend.id));
  return friendsStore.friends
    .filter(f => !withConvo.has(f.id))
    .map(f => ({
      id: `friend-${f.id}`,
      label: f.username,
      glyph: 'avatar' as const,
      avatarUrl: f.avatarUrl,
      status: f.status,
      showStatus: true,
      select: () => selectDM(f),
    }));
});

const recentCommunityRows = computed<Row[]>(() =>
  recentIds.value
    .map(id => communityStore.communities.find(c => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .map(c => ({
      id: `community-${c.id}`,
      label: c.name,
      glyph: 'avatar' as const,
      avatarUrl: c.iconUrl,
      select: () => selectCommunity(c.id),
    }))
);

const recentDMRows = computed<Row[]>(() => dmRows.value.slice(0, 5));

const MAX_PER_GROUP = 8;

const visibleGroups = computed<Group[]>(() => {
  const q = query.value.trim();

  if (!q) {
    const groups: Group[] = [];
    if (recentCommunityRows.value.length) groups.push({ key: 'recent-communities', label: 'Comunidades recientes', rows: recentCommunityRows.value });
    if (recentDMRows.value.length) groups.push({ key: 'recent-dms', label: 'Mensajes recientes', rows: recentDMRows.value });
    return groups;
  }

  const filterRows = (rows: Row[]) => rows.filter(r => fuzzyMatch(q, r.label)).slice(0, MAX_PER_GROUP);

  const groups: Group[] = [];
  const communities = filterRows(communityRows.value);
  if (communities.length) groups.push({ key: 'communities', label: 'Comunidades', rows: communities });
  const channels = filterRows(channelRows.value);
  if (channels.length) groups.push({ key: 'channels', label: 'Canales', rows: channels });
  const dms = filterRows(dmRows.value);
  if (dms.length) groups.push({ key: 'dms', label: 'Mensajes directos', rows: dms });
  const friends = filterRows(friendRows.value);
  if (friends.length) groups.push({ key: 'friends', label: 'Amigos', rows: friends });
  return groups;
});

const visibleRows = computed<Row[]>(() => visibleGroups.value.flatMap(g => g.rows));

watch(query, () => { highlightIndex.value = 0; });

watch(() => props.show, (isShown) => {
  if (!isShown) return;
  query.value = '';
  highlightIndex.value = 0;
  void nextTick(() => searchInputEl.value?.focus());
});

const moveHighlight = (delta: number) => {
  const len = visibleRows.value.length;
  if (!len) return;
  highlightIndex.value = (highlightIndex.value + delta + len) % len;
  const target = visibleRows.value[highlightIndex.value];
  void nextTick(() => document.getElementById(`quick-switcher-row-${target.id}`)?.scrollIntoView({ block: 'nearest' }));
};

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'ArrowDown') { moveHighlight(1); e.preventDefault(); return; }
  if (e.key === 'ArrowUp') { moveHighlight(-1); e.preventDefault(); return; }
  if (e.key === 'Home') { highlightIndex.value = 0; e.preventDefault(); return; }
  if (e.key === 'End') { highlightIndex.value = Math.max(0, visibleRows.value.length - 1); e.preventDefault(); return; }
  if (e.key === 'Enter') {
    const row = visibleRows.value[highlightIndex.value];
    if (row) row.select();
    e.preventDefault();
    return;
  }
  if (e.target !== searchInputEl.value && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    searchInputEl.value?.focus();
  }
};
</script>
