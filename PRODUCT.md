# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary user today:** the author, Ulises Perez, who runs Nexo as a personal product and develops it; the repository is published for portfolio/reference only.
- **Confirmed target audience:** external, self-registering users — not a closed friends-only deployment. The public ambition is confirmed, but no external user base exists yet, so "how a stranger with no context first uses this" is an open design problem rather than a solved one.

## Product Purpose

Nexo is a chat and community client: people create or join communities, organize conversation into categories and channels, talk in real time (text, voice, screen share), direct-message friends, and share files. Success means covering the full social-chat loop in a client that feels light and immediate to use.

## Positioning

The confirmed bet is **weight and speed**, not feature parity: Nexo should feel lighter and faster than established chat clients while still covering the core loop. A neighboring product could not truthfully copy that claim without giving up its own footprint.

## Operating Context

- Three-part monorepo: `nexo-desktop/` (Tauri 2 + Vue 3 + Pinia + Tailwind, pnpm), `nexo-backend/` (Express 5 + Prisma/PostgreSQL + Socket.io), `nexo-cloudflare-worker/` (uploads to R2 via presigned URLs).
- Deployed backend `https://nexo-production-2df4.up.railway.app` (REST + WSS); uploads through `*.workers.dev` / `*.r2.dev`.
- Local development: Vite dev server on `:1420`, backend on `:4000`, seed accounts `nexo_tester` / `nexo_tester2`, demo community "Nexo Studio" with text and voice channels.
- The desktop window opens at 1200×800, minimum 1000×700, and the layout holds a 1000px floor. Shell work has been verified by screenshot readback at 1280×800 against the local dev server.
- Prior product decisions live in `odd/tasks/` (for example `redesign-shell-b.md`, `inline-community-browser.md`); `docs/` is currently empty.
- Real-time states matter during evaluation: presence, unread marks, typing, delivery and read receipts, voice participation, screen-share quality.

## Capabilities and Constraints

Confirmed capabilities: communities with owners and roles; categories and channels (text and voice); direct messages and 1:1 conversations; friends with pending/accepted/rejected requests; real-time messaging over WebSockets; message editing and read receipts; file attachments (image, video, audio, generic) through presigned R2 uploads; profiles with avatar and status; JWT authentication with hashed passwords; screen sharing.

Technical constraints: the Tauri CSP allows only locally bundled fonts and a fixed `connect-src` allowlist, so no runtime webfont fetch and no arbitrary remote assets; native `<dialog>` / `popover` top-layer patterns are deliberate and document-level click-outside handling must not return; Windows/NSIS is the current bundle target.

Explicitly undecided:

- A mobile surface is intended, but whether it is native (iOS/Android design language) or a web-based wrapper is not decided. Until that is decided, the shipped design language is web.
- A notification bell, global server-side search, and an "Archivos" tab were previously declared out of scope and remain unbuilt.

Terminology (Spanish, user-facing): comunidad, categoría, canal, mensaje directo, solicitud de amistad, voz, compartir pantalla.

## Brand Commitments

- Name: **Nexo**.
- Interface copy is Spanish (confirmed as durable for future work).
- Dark theme only; the dark surface is the identity, not a selectable mode.
- No competitor names in code, comments, or copy (confirmed).
- Proprietary license, all rights reserved; the repository is published for portfolio and reference purposes, not for reuse.

## Evidence on Hand

- A working deployment (REST/WebSocket backend plus upload worker) and a runnable desktop client.
- Visual references present as local untracked assets: `.stitch/designs/propuesta-b.html` / `.png` (the incumbent shell proposal) and screenshot readbacks under `.playwright-mcp/`.
- Seed/demo data used for local verification only.

Absences future work must not fabricate: no real customers, testimonials, press coverage, benchmarks, pricing, or licensing claims.

## Product Principles

1. **Weight is the feature.** Prefer the cheaper boot path, fewer round trips, and smaller payloads; a capability that makes the app feel heavier has to earn its place.
2. **Real surfaces only.** If a feature does not exist, it does not appear in the UI, even when a mock shows it.
3. **Spanish first.** Interface copy is written in Spanish for a Spanish-speaking audience.
4. **Extend, do not fork.** New platforms and features build on the shipped client's behavior instead of duplicating it.

## Accessibility & Inclusion

Inherited floor from the current shell, to be preserved: visible focus rings, full keyboard operability for navigation surfaces, `prefers-reduced-motion` respected, and AA contrast on text. No further product-specific accessibility requirement has been confirmed.
