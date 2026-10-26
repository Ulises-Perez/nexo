// Shared reactive state for the community switcher: pinned/recent community
// ids (persisted) and the invite-join flow reused by the switcher panel's
// footer and the "no communities" empty state in Dashboard.vue. Module-scoped
// singleton (same pattern as useDialog/useToast) so Dashboard's app-wide
// Ctrl+1..3 shortcut and CommunitySwitcher.vue always see the same state.
import { ref } from 'vue';
import { useCommunityStore } from '../stores/community';
import { hydrateCache, persistCache, PINNED_COMMUNITIES_KEY, RECENT_COMMUNITIES_KEY } from './persistedCache';
import { dialog } from './useDialog';
import { toast } from './useToast';

const MAX_RECENT = 3;

const pinnedIds = ref<string[]>(hydrateCache<string[]>(PINNED_COMMUNITIES_KEY, 1) ?? []);
const recentIds = ref<string[]>(hydrateCache<string[]>(RECENT_COMMUNITIES_KEY, 1) ?? []);

const isPinned = (id: string): boolean => pinnedIds.value.includes(id);

const togglePin = (id: string): void => {
  pinnedIds.value = isPinned(id) ? pinnedIds.value.filter(x => x !== id) : [...pinnedIds.value, id];
  persistCache(PINNED_COMMUNITIES_KEY, 1, pinnedIds.value);
};

const noteRecent = (id: string): void => {
  recentIds.value = [id, ...recentIds.value.filter(x => x !== id)].slice(0, MAX_RECENT);
  persistCache(RECENT_COMMUNITIES_KEY, 1, recentIds.value);
};

// Accepts either a bare invite code or a pasted "https://.../invite/<code>"
// link and returns just the code.
const extractInviteCode = (input: string): string =>
  input.trim().split(/[\\/]/).filter(Boolean).pop() ?? '';

// Prompts for a code/URL, joins via the same call InviteView.vue uses, and
// returns the joined community's id — or null if the user cancelled or the
// join failed (a toast already reports the failure).
export const promptJoinByInvite = async (): Promise<string | null> => {
  const input = await dialog.prompt({
    title: 'Unirse con invitación',
    message: 'Pegá el código o el enlace de invitación.',
    placeholder: 'código o enlace de invitación',
  });
  if (!input) return null;

  const code = extractInviteCode(input);
  if (!code) {
    toast.error('Código de invitación inválido.');
    return null;
  }

  const result = await useCommunityStore().joinByInvite(code);
  if (!result.ok || !result.communityId) {
    toast.error(result.error || 'No pudimos unirte a la comunidad.');
    return null;
  }

  noteRecent(result.communityId);
  return result.communityId;
};

export function useCommunitySwitcherState() {
  return { pinnedIds, recentIds, isPinned, togglePin, noteRecent, promptJoinByInvite };
}
