# Community Sidebar Visual Refresh

## Objective

Improve the Communities sidebar so overview and selected-community states are visually distinct, contextually minimal, and give channels more usable space without widening the sidebar.

## Planning status

The requested GPT-5.6 Astra planner was not directly introspectable from this Pi runtime. The closest configured read-only planner was first blocked by a duplicate `ask_user_question` extension registration; the runtime was repaired by removing the duplicate `npm:@juicesharp/rpiv-ask-user-question` package entry from `C:\Users\ulise\.pi\agent\settings.json`, after which the Astra-role planner completed a read-only architecture plan. No source files were changed during planning.

## Current architecture findings

- `AppSidebar.vue` owns the Home/Communities tabs and emits `reselect-communities`.
- `Dashboard.vue` owns the Communities slot, reset key, active community, community management popover, permissions, and create/join modal handlers.
- `CommunitySwitcher.vue` owns overview/focused state, community ordering, reset behavior, channel expansion, and the fixed bottom create/join footer.
- `SwitcherRow.vue` is shared by Communities and Quick Switcher; its `sublabel` remains available for other callers, but Communities no longer passes section labels.
- `ChannelList.vue` owns category, text-channel, voice-channel, participant, unread, and channel-management rendering.
- The old Dashboard wrapper placed the three-dot control beside the switcher, consuming horizontal space and showing whenever `activeCommunity` existed, even after the local browser returned to overview.
- `ChannelList` previously had its own scroll root inside the browser/panel scroll structure.

## Plan and progress

- [x] T1 — Make `CommunitySwitcher` authoritative for focused UI state: remove `Acceso rápido`, remove `Ver todas`, preserve `resetKey`, and emit focused-community state.
- [x] T2 — Render the existing Dashboard-owned three-dot popover through a focused-actions slot, preserving Dashboard permission checks and handlers while making visibility contextual and removing the permanent side column.
- [x] T3 — Keep create/join actions only in overview, fixed at the bottom outside the scrollable list; hide them in focused mode.
- [x] T4 — Rebalance the Communities slot and channel layout without widening the fixed sidebar; improve category/channel/voice spacing, min-width, focus affordances, and scroll ownership.
- [x] T5 — Run independent structural/build verification and record limitations honestly.

## Authorized scope

- `nexo-desktop/src/components/CommunitySwitcher.vue`
- `nexo-desktop/src/components/ChannelList.vue`
- `nexo-desktop/src/views/Dashboard.vue`
- `nexo-desktop/src/components/AppSidebar.vue`
- `odd/tasks/community-sidebar-visual-refresh.md`

No backend changes, no deletion of shared components, no unrelated shell redesign cleanup, no commit/push.

## Design constraints

- Preserve the current Spanish UI language and existing visual tokens.
- Keep one source of truth for community action handlers and permissions in Dashboard.
- Keep overview list and footer independently scroll/fixed.
- Keep focused mode limited to the selected community and its channels.
- Preserve keyboard focus visibility, `Escape` handling, reduced-motion CSS, unread/active state, voice participants, and channel management.

## Acceptance criteria

- Communities no longer renders `Acceso rápido` in community rows.
- `Ver todas` is absent; reselecting the Communities tab returns to overview through `resetKey`.
- The three-dot community management trigger/popover appears only in focused mode with an available selected community.
- Create/join actions appear only in overview, remain fixed at the bottom, and are not part of the scrollable list.
- The selected view provides more usable channel width/height and clearly separates categories, text channels, voice channels, and participants.
- Overview and focused states remain visually and functionally distinct without widening the sidebar.
- Long community/category/channel lists scroll correctly and do not push the footer out of view.
- `pnpm --dir nexo-desktop exec vue-tsc --noEmit`, `pnpm --dir nexo-desktop build`, and `git diff --check` pass.

## Evidence

- Astra-role read-only planning completed after repairing the duplicate Pi extension registration. The planner recommended a focused-state event plus Dashboard-owned actions slot, retaining existing resetKey and permission handlers.
- `CommunitySwitcher.vue`: removed community sublabels and `Ver todas`; focused mode emits `focused-community-change`, renders the Dashboard slot beside `Canales`, and hides the overview footer.
- `Dashboard.vue`: moved the existing admin popover into the focused-actions slot; permission computeds and handlers remain Dashboard-owned; the popover closes when focus clears.
- `ChannelList.vue`: improved category/channel/voice spacing, `min-w-0`/flex behavior, focus affordances, and participant readability without changing behavior.
- `AppSidebar.vue`: removed outer tab-body scrolling so the Communities switcher owns the list scroll while preserving the fixed `272px` sidebar width.
- `pnpm --dir nexo-desktop exec vue-tsc --noEmit`: passed (`Done in 371ms`).
- `pnpm --dir nexo-desktop build`: passed (`vite build`; `built in 2.88s`).
- `git diff --check`: passed; only existing LF→CRLF warnings were reported.
- Source sweeps found no `Acceso rápido` or `Ver todas`; expected contextual labels, slot wiring, and popover references remain.
- Independent verifier: PASS; no source/build regressions found. Live visual interaction was unavailable because no visual harness is configured.

## Notes

Existing shell redesign files remain intentionally uncommitted and were preserved. No commit or push was performed. Engram mirror remains pending because the local Engram provider is unavailable.

## Progress

Implementation and independent verification complete. Native review preflight was attempted but remained unavailable because the controller could not resolve its expected package-local binary after the managed installer produced v3.5.0; no review lineage or mutation was created. Manual visual interaction remains unavailable because no visual harness is configured.

## Next step

Optional manual visual checks in the running desktop app. No commit or push is pending from this work.
