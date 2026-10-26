# shell-header-simplify

## Objective
Simplify the desktop shell's navbar and content headers after trying `redesign-shell-b`: remove redundant controls now that the sidebar already carries the navigation signal, and make every section's header consistent (no breadcrumbs, same 44px shell).

## Problem / Why
After using the redesigned shell, the user found: the navbar's "Nueva comunidad" button duplicates the switcher's own entry point; ChatArea's Chat/Voz/Miembros tablist is redundant because clicking a channel in the sidebar already communicates chat-vs-voice intent; the Miembros panel shows a headcount where a close (X) affordance would be more useful; the community switcher's search field will be replaced by a future navbar-driven global search, so it should go now; and removing the breadcrumbs means every section's content header should be visually consistent.

## Scope (authorized)
Desktop only (`nexo-desktop/src`). No backend changes.
- Remove `AppNavbar.vue`'s "Nueva comunidad" button (still reachable via `CommunitySwitcher`'s footer + the empty-community state).
- `ChatArea.vue`: delete the Chat/Voz/Miembros tablist; content follows the selected sidebar channel (voice channel selected → voice panel; text channel selected → chat). Add a single icon-only button to open/close the right inspector.
- `MemberList.vue` / `DMUserCard.vue`: replace the member-count badge with an X close button for the inspector (`setInspectorOpen(false)`).
- Remove breadcrumbs from `ChatArea.vue`, `HomeMain.vue`, `FriendRequests.vue`; keep each 44px header shell so every section aligns.
- `CommunitySwitcher.vue`: remove the popover's search input and its filtering (assumption: this is "the search bar" the user means — see Discovery below); Fijadas/Recientes/Todas become static lists.
- Out of scope: implementing the future navbar-driven global search itself (later work); `MemberList`'s own member-filter input (different, narrower feature); `VoicePanel`/voice store internals; `QuickSwitcher`; `AppSidebar` shortcuts/persistence.

## Discovery / Assumption (flagged, not user-confirmed)
"la barra de busqueda" is read as the `CommunitySwitcher` popover's own search `<input>` — the only search field in this redesign besides the navbar's quick-switcher trigger (explicitly named as the future home of the new search) and `MemberList`'s narrower member filter (not mentioned, left untouched).

## Design decisions (from Fable's plan)
1. **Chat/voice follows selection, not a tab.** Route every channel click through `Dashboard.selectChannel`: voice channel → `communityStore.setActiveChannel(id)` + `voiceStore.joinVoice(id)`, return early (no `chatStore.joinChannel`/fetch — matches old Voz-tab behavior, text room stays joined for unread counts). `ChannelList.handleChannelClick` becomes a single `emit('select-channel', id)`. `ChatArea` derives `showVoice` from whether the selected channel (via `communityStore.activeChannelId`) is type `voice`, instead of a local `contentTab` ref. Re-clicking the already-connected voice channel re-selects it (the only way back to the voice panel after browsing text chat, since `joinVoice` early-returns when already connected).
2. **Inspector affordance:** a single icon-only button in `ChatArea`'s header (people glyph / person glyph) toggles the inspector open; the X inside `MemberList`/`DMUserCard` closes it. Both call the existing `useInspectorState()` — no new state.
3. **Breadcrumb removal is section-wide**, not just ChatArea, for consistent header alignment across Home/Solicitudes/Chat.
4. Scroll-reset watcher in `ChatArea` must also fire when `showVoice` flips back to `false` (the chat `<main>` remounts), or the view lands at scrollTop 0.

## TDD
- Mode: **off** (no runners). Checks = `vue-tsc`, `pnpm build`, `rg` dead-reference sweep, visual readback at 1280×800 against the reference screenshot the user provided.

## Tasks
- [x] T1 — Voice/chat follows sidebar selection. `Dashboard.selectChannel` (voice branch: `setActiveChannel` + `joinVoice`, early return); `ChannelList.handleChannelClick` → single emit; `Dashboard.onQuickSwitcherSelectChannel` drops its channel-type branch; `ChatArea.vue` removes tab state, adds `selectedChannel`/`showVoice` computeds, switches body on `showVoice`, extends the scroll-reset watcher.
- [x] T2 — Headers aligned, breadcrumbs gone, inspector affordances. `ChatArea.vue` header → `justify-end` + icon-only inspector toggle, delete dead `communityName`. `HomeMain.vue`/`FriendRequests.vue` drop their breadcrumb blocks, keep the 44px shell. `MemberList.vue` count badge → `IconClose` button calling `setInspectorOpen(false)`. `DMUserCard.vue` gets the same X overlaid on its banner. Fix the stale aside comment in `Dashboard.vue`.
- [x] T3 — Navbar and switcher trims. `AppNavbar.vue` removes the "Nueva comunidad" button + `create-community` emit; `Dashboard.vue` drops the binding. `CommunitySwitcher.vue` removes the search input + `query`/`matchesQuery` filtering; panel gets `tabindex="-1"` and is focused on open (keyboard nav needs a focus target once the input is gone).
- [x] T4 — Checks. `npx vue-tsc --noEmit` and `pnpm build` exit 0. `rg -n "contentTab|chat-tab-|matchesQuery|searchInputEl|create-community" nexo-desktop/src` → only the switcher-footer emit/binding remain. Visual readback at 1280×800: community chat (inspector open → X → icon reopens), click voice channel → panel, click text channel → chat, re-click voice channel → panel again, leave voice → join empty state, DM view + X, Home Amigos, Home Solicitudes, switcher popover keyboard nav with no input field.

## Acceptance criteria
- No "Nueva comunidad" button in the navbar; still reachable via the switcher.
- No Chat/Voz/Miembros tablist in ChatArea; selecting a channel in the sidebar alone decides chat vs. voice.
- Inspector opens via one icon button, closes via an X inside the panel.
- No breadcrumbs anywhere; every section header is the same 44px shell.
- No search input in CommunitySwitcher's popover.
- Typecheck/build green; readback matches the reference screenshot's structure.

## Progress / Evidence
- 2026-09-18 created after Fable's planning pass (agent `a5f9bf269460f3dd0`) over the current ChatArea/Dashboard/ChannelList/CommunitySwitcher/MemberList/DMUserCard/HomeMain/FriendRequests/AppNavbar code.
- 2026-09-18 T1-T3 implemented by a Sonnet writer. `npx vue-tsc --noEmit` exit 0, `pnpm build` exit 0 (236 modules, 2.83s). `rg` sweeps clean (only unrelated `QuickSwitcher.vue`'s own `searchInputEl`, and the switcher-footer `create-community` emit/binding survive, as expected). `git diff --stat` for the touched files: 40 files changed, 1627(+)/1566(-) (includes prior redesign-shell-b carryover in the working tree).
- 2026-09-18 T4 (checks): orchestrator spot-checked `vue-tsc`, then did a Playwright readback at 1280×800 against the local backend (user nexo_tester): community chat with inspector open→X-close→icon-reopen, voice-channel click → VoicePanel auto-shown, text-channel click → chat returns, community switcher popover with no search input (arrow-key nav works, focus lands on the panel), DM view with the X on `DMUserCard`, Home Amigos (aligned, no breadcrumb), Home Solicitudes (aligned empty header band). Screenshots: `.playwright-mcp/shs-01..09-*.png`. Stale HMR console errors from the writer's live-editing session were confirmed gone on a fresh reload (0 errors/warnings since last navigation).
- 2026-09-18 Opus audit (agent `aa41c6b585c436922`) found one **critical** bug T4's happy-path readback missed: `Dashboard.selectChannel`'s guard compared *selection* (`communityStore.activeChannelId`) instead of *effective state* (`voiceStore.connectedChannelId` / `chatStore.activeChannelId`), so re-clicking a voice channel after leaving it, retrying a failed join, or returning to a community from a DM were all dead clicks. Plus 3 should-fix issues: `stores/chat/socketHandlers.ts`'s channel-deleted cleanup could leave the wrong (actually-joined) text room when a merely-selected voice channel was deleted; `ChatArea.vue` didn't show `VoicePanel` during its connecting/reconnecting window (showed the "not in voice" empty state instead, risking a duplicate `joinVoice` call); `ChannelList.vue`'s `isChannelActive` didn't highlight a selected-but-disconnected voice channel, desyncing sidebar and content. Two nitpicks flagged as explicitly out of scope (pre-existing `Enter`-on-pin-button propagation in `CommunitySwitcher`'s `onPanelKeydown`; missing `aria-activedescendant`) — left untouched.
- 2026-09-18 Correction round by a Sonnet writer (agent `a0adcd23e69c7dcb4`): fixed all 4 findings at their root (the guard now checks `voiceStore.connectedChannelId`/`chatStore.activeChannelId` per branch instead of selection; socket handler only calls `leaveChannel()` when the deleted id matches the actually-joined room; `ChatArea`'s voice gate also covers `isConnecting`/`isReconnecting`; `ChannelList`'s voice highlight also covers "selected"). Also removed two now-confirmed-dead leftovers (`CommunitySwitcher`'s unused `triggerEl` ref, the dead `channelType` field in the quick-switcher channel-select payload). `vue-tsc`/`pnpm build` exit 0 again. Orchestrator re-verified the critical fix live: disconnect voice → re-click the same voice channel → reconnects correctly (previously a dead click).

## Next step
Feature complete, both the writer's implementation and the Opus audit's findings verified. Not committed yet — same as `redesign-shell-b`, pending the user trying it further.
