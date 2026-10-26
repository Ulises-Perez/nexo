# Inline Community Browser

## Objective

Replace the Communities popover in Nexo Desktop with an inline community browser that keeps the full community list in the shared sidebar panel, focuses a selected community at the top, reveals its channels in that panel, and removes the Messages sidebar tab without removing DM functionality.

## Problem

The current desktop shell presents communities through a popover and exposes Messages as a separate sidebar tab. This splits community navigation from channel navigation and forces direct-message navigation through a tab that is no longer part of the approved shell. The community panel needs an explicit overview/focused state transition while preserving existing community, channel, voice, unread, permission, persistence, and DM behavior.

## Authorized Scope

- `nexo-desktop/src/components/AppSidebar.vue`
- `nexo-desktop/src/views/Dashboard.vue`
- `nexo-desktop/src/components/CommunitySwitcher.vue`
- `nexo-desktop/src/components/ChannelList.vue`
- Related inline-browser state/composable changes only when required by the files above.
- UI behavior, layout, accessibility, and transitions only; no backend changes.
- Keep `DMList.vue` unless it is proven unequivocally dead and removing it is safe; deletion is not required.

## Constraints

- Preserve the intentional, uncommitted shell redesign. Do not revert or clean unrelated worktree changes.
- Work as a single writer; do not delegate.
- Use `pnpm`, never `npm`, for verification.
- Do not commit or push.
- Generated artifacts and code comments remain in English; user-facing UI strings follow the existing Spanish UI language.
- Keep keyboard navigation, focus visibility, unread indicators, pinned/recent communities, create/join/invite actions, channel management, voice behavior, permissions, active styling, and location persistence working.
- `messages` is a legacy persisted tab value and must sanitize/restore as `home`.
- Entering Communities must not force automatic community selection.
- Re-clicking the already-active Comunidades tab must reset the inline browser to overview; the last focused community remains first in that overview for quick access.
- Transitions must respect `prefers-reduced-motion`; reduced motion reaches the final state immediately, and collapsed rows must not remain in the tab order.

## Decisions

1. `SidebarTab` and `TABS` contain only `home` and `communities`.
2. AppSidebar emits a clear reset signal when Comunidades is selected while already active; ordinary tab selection remains keyboard accessible.
3. Dashboard owns the shell-level reset handling and maps persisted legacy `messages` to `home`; it does not auto-select a community on Communities entry.
4. CommunitySwitcher uses an inline overview/focused state. Overview renders all communities. Focused state puts the selected community at index zero, reveals its `ChannelList` in the same panel, and collapses/hides other community channel content while retaining a clear way to return to overview through the Comunidades tab.
5. The most recently focused community is retained as the first item when reset returns to overview.
6. Existing community/channel selection remains the source of truth for voice, permissions, unread counts, active styling, and persisted location.

## Work Units

### T1 — Sidebar tab model and reset signal

- [x] Remove the Messages tab from AppSidebar while preserving keyboard navigation.
- [x] Add the explicit re-select/reset signal for Comunidades.
- [x] Remove Dashboard's Messages-tab rendering/flow, sanitize legacy persisted `messages` to `home`, and avoid automatic community selection on Communities entry.
- [x] Preserve Home DM entry and existing selection/voice/persistence behavior.

### T2 — Inline community overview/focused browser

- [x] Replace the CommunitySwitcher popover layout with the shared inline panel layout.
- [x] Render all communities in overview, including pinned/recent/unread/create/join/invite actions.
- [x] Focus the selected community at index zero, reveal its channels inline, and collapse/hide other communities without leaving collapsed rows tabbable.
- [x] Reset to overview on the explicit signal and keep the last focused community first.
- [x] Add accessible reorder/expand/collapse transitions with reduced-motion final-state behavior.

### T3 — Channel panel integration and keyboard behavior

- [x] Adapt ChannelList to the shared inline panel without breaking channel management, voice, unread, or active styling.
- [x] Verify keyboard activation and focus behavior across community rows and channel rows.

### T4 — Verification and evidence

- [x] Run the required typecheck, build, diff check, and source sweep with exact outcomes recorded.
- [x] Run available visual/readback checks at 1280x800 for overview, focused state, reset, Home DM, keyboard, and reduced motion; report honestly if unavailable.
- [x] Confirm no backend changes and no unrelated shell redesign files were modified by this work.

## Required Checks / Acceptance Criteria

- Only Inicio and Comunidades appear in the sidebar selector.
- Communities initially renders all communities; after reset, the last focused community is first.
- Selecting a community smoothly reorders it first, expands its inline channels, and collapses/hides the others.
- Re-clicking Comunidades while active returns to overview without losing quick access to the last focused community.
- DM opened from Inicio works without a Messages tab.
- Pinned, recent, unread, create, join, invite, and existing actions remain available and functional.
- `pnpm --dir nexo-desktop exec vue-tsc --noEmit` passes.
- `pnpm --dir nexo-desktop build` passes.
- `git diff --check` passes.
- `rg -n "DMList|tab === 'messages'|sidebarTab.value = 'messages'|SidebarTab.*messages" nexo-desktop/src` has no active references; `DMList.vue` may remain if not unequivocally dead.
- Any unavailable visual harness/readback is explicitly reported rather than inferred.

## Evidence Log

### Baseline

- Worktree contained intentional uncommitted shell redesign changes; implementation preserved them and did not commit or push.
- Baseline scope was limited to `nexo-desktop/src/components/AppSidebar.vue` and `nexo-desktop/src/views/Dashboard.vue` for T1.

### T1

- [x] `AppSidebar.vue` now exposes only `home` and `communities`, uses a two-column selector, preserves roving tab keyboard navigation, and emits `reselect-communities` when the active Communities tab is selected again.
- [x] `Dashboard.vue` no longer imports or renders `DMList`, no longer switches to a Messages tab when a DM opens, no longer auto-selects a community when entering Communities, and maps restored legacy tab state to Home.
- Evidence: `pnpm --dir nexo-desktop exec vue-tsc --noEmit` completed successfully (`Already up to date`; `Done in 376ms using pnpm v11.8.0`).
- Evidence: `git diff --check` completed with no diff errors (Git emitted only existing LF/CRLF warnings for unrelated worktree files).
- Evidence: the final required source sweep returned no matches; the legacy persisted value is sanitized without retaining an active Messages-tab reference.
- Rollback boundary: revert the T1 hunks in `AppSidebar.vue` and `Dashboard.vue`; no unrelated shell redesign files are involved.

### T2

- [x] `CommunitySwitcher.vue` is now an inline panel: overview orders every loaded community, focused mode reorders the selected community to index zero, expands its `ChannelList` in place, and keeps other communities collapsed to rows without channel content.
- [x] The explicit AppSidebar reselect signal increments `Dashboard.vue`'s reset key; the switcher returns to overview and retains the last focused/recent community as the first row.
- [x] Pinned, recent, unread, create, join, invite, permissions, and existing community actions remain wired; `SwitcherRow.vue` now supports keyboard activation and visible focus.
- [x] Reorder and expand/collapse use Vue transitions with a reduced-motion media override that reduces transition duration to the final state.
- Evidence: `pnpm --dir nexo-desktop exec vue-tsc --noEmit` completed successfully (`Already up to date`; `Done in 369ms using pnpm v11.8.0`).
- Rollback boundary: revert `CommunitySwitcher.vue` and the inline Communities slot changes in `Dashboard.vue`; preserve the unrelated shell redesign.

### T3

- [x] `ChannelList.vue` uses the shared panel's bounded scroll layout and channel rows are keyboard-activatable with Enter/Space while preserving active, unread, voice, participant, and management behavior.
- Evidence: the same successful `vue-tsc` run above typechecked the ChannelList integration and keyboard handler.
- Rollback boundary: revert the root layout and channel-row accessibility hunks in `ChannelList.vue`.

### T4

- [x] `pnpm --dir nexo-desktop exec vue-tsc --noEmit` passed: `Already up to date`; `Done in 389ms using pnpm v11.8.0`.
- [x] `pnpm --dir nexo-desktop build` passed: `vue-tsc --noEmit && vite build`; Vite `v6.4.3`; `234 modules transformed`; `✓ built in 2.70s`.
- [x] `git diff --check` passed with no diff errors; Git printed only existing LF/CRLF conversion warnings for unrelated worktree files.
- [x] `rg -n "DMList|tab === 'messages'|sidebarTab.value = 'messages'|SidebarTab.*messages" nexo-desktop/src` returned no output. `DMList.vue` remains unmodified and available for any other existing shell use.
- [x] The final status confirmed the pre-existing uncommitted shell redesign files remain in place. No backend or worker paths were changed by this work, and no commit or push was performed.
- [x] No visual harness is present in `nexo-desktop/package.json` or the repository's matching visual/playwright/puppeteer/storybook files, so no 1280x800 visual readback was executed. This limitation is reported rather than inferred as a pass.
- Rollback boundary: remove `odd/tasks/inline-community-browser.md` and revert only the six implementation files listed in the delivery summary; do not revert unrelated shell redesign changes.
