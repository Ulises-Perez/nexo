# Community Sidebar Hardening

## Objective

Implement the validated design plan for the selected-community sidebar: maximize usable space, preserve a single scroll region, harden focus and keyboard behavior, and reconcile focused state with external navigation and community removal.

## Scope

- `nexo-desktop/src/components/AppSidebar.vue`
- `nexo-desktop/src/components/CommunitySwitcher.vue`
- `nexo-desktop/src/components/ChannelList.vue`
- `nexo-desktop/src/components/SwitcherRow.vue`
- `nexo-desktop/src/components/QuickSwitcher.vue` (verification/read-only unless shared row contract requires a compatible change)
- `nexo-desktop/src/views/Dashboard.vue`
- `odd/tasks/community-sidebar-hardening.md`

No backend changes, dependency installation, data mutation, commit, or push.

## Work units

- [x] T1 — Harden the flex-height and scroll chain. Keep the tab body, Communities slot, focused header, channel list, overview footer, and voice bar correctly sized at short heights with one scroll owner.
- [x] T2 — Improve row width and control behavior. Preserve shared `SwitcherRow` compatibility, ensure long names yield to trailing controls, and prevent pin/settings actions from selecting their parent row through keyboard propagation.
- [x] T3 — Make voice participants keyboard-accessible without changing click/context-menu behavior; preserve voice, muted, sharing, and profile actions.
- [x] T4 — Reconcile focused state. Reset when the focused community disappears, synchronize safe external community selection paths, keep reset/reselect behavior predictable, and close stale admin popovers.
- [x] T5 — Harden admin popover and focus behavior. Preserve Dashboard ownership of permissions/handlers; define Escape/light-dismiss behavior and avoid stale anchors without duplicating state.
- [x] T6 — Verify with static checks and, where available without live data mutation, isolated browser/runtime checks. Record unavailable visual evidence honestly.

## Design decisions

- Keep the sidebar width at 272px.
- Use a compact selected-community header with subtle separators rather than a heavy nested card.
- Keep the voice bar outside the Communities scroll region and prevent it from collapsing.
- Keep one primary scroll owner in `CommunitySwitcher`.
- Keep Dashboard as the owner of community admin permissions and handlers; CommunitySwitcher owns visual focused state.
- Do not automatically focus a community merely because it is active from restored location or Quick Switcher unless the existing user action explicitly enters the Communities browser.

## Acceptance criteria

- At short heights, the sidebar has no clipping or horizontal overflow; the list scrolls while tab controls/footer/voice bar remain usable.
- With long community/category/channel/participant names, names truncate and trailing badges/actions stay accessible.
- Pin/settings/share actions do not trigger parent row selection when activated with Enter/Space.
- Voice participants are keyboard reachable and preserve profile/menu behavior.
- Escape closes an open admin popover before changing browser view; Escape without a popover returns focused mode to overview.
- Removing the focused community cannot leave an empty focused view; overview/footer return.
- Reselecting Communities still resets to overview; external Quick Switcher/shortcut/restored-location flows do not leave stale focused state.
- Active/unread/permissions/voice behavior remains unchanged.
- `pnpm --dir nexo-desktop exec vue-tsc --noEmit`, `pnpm --dir nexo-desktop build`, and `git diff --check` pass.

## Validation matrix

Use non-mutating fixtures or source verification where possible:

- Viewports: 1280x800, 1024x600, 800x360; sidebar remains 272px.
- Communities: 0, 1, 30; include pinned/recent/unread states.
- Channels: 12 categories × 20 channels, mixed text/voice; unread counts 1, 99, 120.
- Voice: 0, 1, 15 participants; muted, locally muted, sharing, speaking.
- Names: 96–120 characters, no spaces, spaces, emoji/CJK.
- Permissions: administrator and regular member.
- Navigation: row selection, reset via Communities tab, Escape, Quick Switcher, Ctrl+1..3, restored location, community removal.

## Evidence

- `AppSidebar.vue` now provides a flex-height chain with `overflow-hidden` tab body and a non-collapsing `shrink-0` voice bar.
- `CommunitySwitcher.vue` retains one primary scroll owner, keeps the overview footer outside that scroll, and resets focused mode if the selected community disappears.
- `SwitcherRow.vue` and `ChannelList.vue` protect long names and trailing controls with `min-w-0`, `flex-1`, `truncate`, and `shrink-0`; pin/category/channel/share controls stop keyboard propagation.
- Voice participants now expose keyboard row semantics and Enter/Space handling while preserving click/context/profile/menu behavior.
- `Dashboard.vue` retains permission/action ownership, closes the admin popover on capture-level Escape before browser reset, and resets the browser for QuickSwitcher and Ctrl/⌘+1..3 external selections.
- `pnpm --dir nexo-desktop exec vue-tsc --noEmit`: passed (`Done in 407ms`).
- `pnpm --dir nexo-desktop build`: passed (`234 modules transformed`; built in 2.92s).
- `git diff --check`: passed; only existing LF→CRLF warnings were reported.
- Independent verification: PASS for static behavior and build; runtime remains partial because no browser interaction was run.

## Progress

Implementation complete. Static verification passed. Browser-only clipping, native popover anchoring/light-dismiss, and real focus movement remain unverified because the task forbids starting live services and the repository has no configured visual/browser harness. Native review preflight was attempted but unavailable because the controller could not resolve its expected package-local binary; no review lineage or mutation was created. Engram mirror is pending because the local Engram provider is unavailable.
