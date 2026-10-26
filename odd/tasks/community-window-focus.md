# Community Window Focus

## Objective

Simplify the inline Communities window and isolate the selected community while preserving existing navigation behavior.

## Problem

The community browser repeated its purpose with a visible `Comunidades` title and `Todas tus comunidades`/`Comunidad enfocada` subtitle. In focused mode it also displayed every community, which made the selected community less prominent.

## Plan

- [x] T1 — Remove the redundant title/subtitle block while retaining the focused-only `Ver todas` reset action.
- [x] T2 — In focused mode, render only the selected community row and its inline channels; preserve overview ordering, reset behavior, create/join actions, keyboard interaction, and reduced-motion transitions.
- [x] T3 — Verify the scoped change with typecheck/build and diff/source checks without touching unrelated shell redesign work.

## Authorized Scope

- `nexo-desktop/src/components/CommunitySwitcher.vue`
- `odd/tasks/community-window-focus.md`

No backend changes or unrelated shell redesign cleanup were authorized.

## Acceptance Criteria

- The Communities window no longer shows `Comunidades`, `Todas tus comunidades`, or `Comunidad enfocada` as headings.
- Selecting a community leaves only that community visible in the window and keeps its channels available inline.
- Returning to overview restores the community list with the existing last-focused ordering.
- Create/join controls, keyboard activation, unread/active state, and reduced-motion behavior remain intact.
- `pnpm --dir nexo-desktop exec vue-tsc --noEmit` passes.
- `pnpm --dir nexo-desktop build` passes.
- `git diff --check` passes.

## Evidence

- Planning: the available read-only exploration role (Astra-equivalent) confirmed the existing `overview | focused` state and recommended filtering focused rows in `CommunitySwitcher.vue`.
- Implementation: the available bounded worker role (Luna-equivalent) removed the redundant heading block and filters focused mode to `focusedCommunityId`.
- `pnpm --dir nexo-desktop exec vue-tsc --noEmit`: passed (`Already up to date`; `Done in 367ms using pnpm v11.8.0`).
- `pnpm --dir nexo-desktop build`: passed (`234 modules transformed`; built successfully in 2.85s).
- `git diff --check`: passed; Git reported existing CRLF conversion warnings across the intentionally uncommitted shell redesign files.
- `rg -n "Comunidades|Todas tus comunidades|Comunidad enfocada" nexo-desktop/src/components/CommunitySwitcher.vue`: no matches; exit 1 is expected for the absence check.
- Independent verifier: feature behavior passed; it reported the task document was stale before this update. The document is now reconciled.
- Native review was attempted after the required inspect flow. The provider declined this candidate's review consent because the working tree contains a high-risk broad candidate; native assess was unavailable, so the required independent verifier ran and passed the scoped checks.

## Notes

The existing shell redesign files are intentionally uncommitted and were preserved. The requested Astra/Luna names are not configured subagent identities; the closest available read-only planner and bounded worker roles were used instead. No commit or push was performed.

## Progress

Complete. The scoped CommunitySwitcher change is implemented and verified. Engram mirror remains pending because the local Engram provider is unavailable.

## Next Step

Human review of the updated Communities window in the running desktop UI is recommended; no automated visual harness is configured in this repository.
