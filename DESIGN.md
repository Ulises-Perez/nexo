---
name: Nexo
description: A dark, dense community client built from slate tiers, hairline seams, one indigo signal, and a mono voice for machine facts.
colors:
  window: "#0d0b0a"
  surface: "#13110f"
  sidebar: "#1a1715"
  elevated: "#221e1c"
  seam: "rgba(255, 241, 226, 0.07)"
  accent: "#ab5930"
  accent-hover: "#9f4a1a"
  accent-text: "#c37f59"
  accent-muted: "rgba(171, 89, 48, 0.12)"
  selected-fill: "rgba(171, 89, 48, 0.15)"
  selected-border: "rgba(171, 89, 48, 0.30)"
  text-primary: "#f5f3f1"
  text-secondary: "#a79c92"
  text-muted: "#948679"
typography:
  display:
    fontFamily: "Geist Sans, system-ui, -apple-system, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Geist Sans, system-ui, -apple-system, sans-serif"
    fontSize: "24px"
    fontWeight: 600
  title:
    fontFamily: "Geist Sans, system-ui, -apple-system, sans-serif"
    fontSize: "20px"
    fontWeight: 600
  body:
    fontFamily: "Geist Sans, system-ui, -apple-system, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  label:
    fontFamily: "Geist Sans, system-ui, -apple-system, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.1em"
  meta:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 400
rounded:
  base: "10px"
  tile: "6px"
  micro: "4px"
  pill: "9999px"
spacing:
  row-y-tight: "6px"
  row-y: "8px"
  row-x: "10px"
  control-x: "16px"
  header-x: "20px"
  panel-pad: "24px"
  panel-pad-lg: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "0 24px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "#ffffff"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "0 16px"
    height: "36px"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.micro}"
    size: "28px"
  input-text:
    backgroundColor: "{colors.sidebar}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "0 10px"
    height: "36px"
  row-active:
    backgroundColor: "{colors.selected-fill}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "8px 10px"
  pill-unread:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    padding: "0 4px"
    height: "16px"
  panel:
    backgroundColor: "{colors.elevated}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.base}"
    padding: "24px"
  tabs-active:
    backgroundColor: "rgba(255, 255, 255, 0.10)"
    textColor: "#ffffff"
    rounded: "{rounded.base}"
    padding: "4px 10px"
---

# Design System: Nexo

## Overview

**Creative North Star: "Modern Architectural Slate"**

Nexo is worked stone, not painted surface. The shell is four planes cut from one material — the window, the content surface, the rail, and the elevated tier that carries anything which floats — held together by fine joints instead of outlines. Nothing is drawn on top of the material: no borders, no gradients, no ornament, no shadow pretending a panel is hovering above the page. The tiers are distinct enough to be read at a glance, and that difference is the entire vocabulary of depth.

The tone is precise and silent. This is an interface meant to be occupied for hours while a conversation runs, so it is dense on purpose: 13px body copy, 8px row rhythm, mono metadata set small beside bigger ideas. Density is not clutter here; clutter is color that does not mean anything. One copper signal marks state and the primary action, and it earns its presence by being rare — the rest of the screen is a controlled range of warm near-black stone.

What the system refuses is equally load-bearing. It is not playful, not gamified, not decorated with color for the sake of variety; a second accent hue, a gradient, or a floating card with a soft glow is not a style choice inside this world, it is a different world. The product bet recorded in PRODUCT.md is weight and speed, and every gram spent on decoration is a gram taken from the thing that makes Nexo worth using.

**Key Characteristics:**
- Four fixed tonal tiers: Ink Black `#0d0b0a` → Slate Ink `#13110f` → Deep Slate `#1a1715` → Raised Graphite `#221e1c`.
- Every seam is an inset 1px hairline of warm white (`rgba(255, 241, 226, 0.07)`); borders are never used.
- One signal color, Signal Copper (`#ab5930`), marking state and the primary action on roughly 10% of any screen or less — and sitting 227° of hue away from the indigo family the retired accent occupied.
- Machine facts in Geist Mono, human prose in Geist Sans at 13px.
- One radius (10px) for every panel, control, row and tile.
- No drop shadows: separation comes from tier contrast, hairlines, and the modal scrim.
- Contained motion: 150–200ms tone and opacity changes, one authored entrance per menu and per context change, never a loop and never a row moving under the pointer.

## Colors

A warm graphite family sitting at the bottom of the lightness range — stone, not steel — lit by a single copper signal.

### Primary

- **Signal Copper** (`#ab5930`): the only chromatic voice in the system. It fills the primary action, draws the focus ring at 60% opacity, carries unread counts, marks the active row's dot, and heads loading spinners.
- **Signal Copper Deep** (`#9f4a1a`): hover and active state for any filled accent surface. White on it measures 6.05:1.
- **Signal Copper Light** (`#c37f59`): the accent used as *text* on a dark tier — links, inline hints, the accent-coloured words inside helper copy. The fill tone cannot carry text at 3.77:1 on Slate Ink; this one measures 5.83:1.
- **Signal Copper Haze** (`rgba(171, 89, 48, 0.12)`): hover tint for menu and settings rows only (two sites today — it is a whisper, not a surface).
- **Selected Fill** (`rgba(171, 89, 48, 0.15)`) with **Selected Border** (`rgba(171, 89, 48, 0.30)`): the selection idiom for rows. Translucent by construction, so it reads correctly on any tier.

### Neutral

- **Ink Black** (`#0d0b0a`): the window tier — the navbar, the auth and invitation ground, and the ring around the navbar presence dot.
- **Slate Ink** (`#13110f`): the content tier — the scrollable work area and the base page background.
- **Deep Slate** (`#1a1715`): the rail tier — sidebar, inspector, and every input well.
- **Raised Graphite** (`#221e1c`): the elevated tier — dialogs, popovers, toasts, attachment cards, the update banner.
- **Hairline White** (`rgba(255, 241, 226, 0.07)`): the only seam color in the system.
- **Chalk** (`#f5f3f1`): primary text, field values, active row labels.
- **Dust** (`#a79c92`): secondary text — section headers, labels, idle rows.
- **Ash** (`#948679`): metadata, placeholders, and mono facts.

**The One Signal Rule.** The accent appears on at most ~10% of a screen. Its rarity is what makes it readable as state; two accent hues never coexist, and a color that exists to add variety is drift.

**The Unpainted Stone Rule.** Never tint a tier with the accent. A selected list row is marked by a 1px copper edge (`.row-edge`, drawn from the top in 160ms) plus Chalk text — not by a fill — so the sidebar stays quiet on every tier. The 15% fill survives only where the shape itself is the control (segmented tab segments, modal option cards), and the solid accent stays reserved for the primary action, unread counts and the active voice dot.

**The Measured Signal Rule.** The signal hue must stay far from the colour families this product is compared to. The retired accent (`#6366f1`) measured OKLCH hue 277.1 against a competitor's 273.9 — the same colour with a different name — and `#99aab5` in the role-colour defaults was literally that competitor's greyple. The copper signal sits at hue 45.6. Any future palette change is verified by hue distance and contrast maths, not by eye.

**The Hairline Rule.** Separation is an inset 1px hairline of warm white at 7%, never a border: borders consume layout and would make the tiers shift when state changes. **The one exception is the sidebar**, which is seam-free by design — its rail, panel and content column separate by tier tone and spacing alone (`#0d0b0a` → `#1a1715` → `#13110f`), because a stack of stacked panels with rules reads as a table, not as a workspace. The `hairline-t|r|b|l` utilities **compose**: each side contributes an inset shadow fragment through a custom property, and the shared declaration replays Tailwind's `--tw-ring-*` and `--tw-shadow` variables, so stacking all four paints a real frame and a focus ring or utility shadow still lands on the same element. The `app.border` and `app.borderSubtle` tokens stay deleted — the seam token is `app.seam`.

**The Ash Floor Rule.** Ash measures 5.33:1 on Slate Ink, 5.05:1 on Deep Slate and 4.68:1 on Raised Graphite — it clears AA on every tier, so metadata, hints and placeholders may use it. Do not darken it to buy hierarchy: it is already the floor, and the tier below it belongs to Dust (7.01:1) and Chalk (17.02:1).

## Typography

**Display Font:** Geist Sans (with system-ui, -apple-system fallback)
**Body Font:** Geist Sans (same stack — one text face does all the work)
**Label/Mono Font:** Geist Mono (with ui-monospace fallback)

**Character:** A single geometric grotesque carries every human word, while a mono face is held in reserve for what the machine wrote. The result reads as instrument labeling: quiet, exact, and dense, with hierarchy built from weight and case rather than from size jumps.

Only three sans weights and two mono weights are actually bundled (`nexo-desktop/src/main.ts:8-12`: sans 400/500/600, mono 400/500, latin subset only). That is the whole palette of voices.

### Hierarchy

- **Display** (600, 30px): the invitation hero initial — the largest artifact in the product and the only true display moment.
- **Headline** (600, 24px): auth titles and the community name on an invitation card.
- **Title** (600, 20px): user panel, profile and modal titles.
- **Body** (400, 13px): message text, field values, and control labels; 12–13px on the navbar; 14px is used only inside the auth form.
- **Label** (600, 11px, 0.1em, uppercase, Dust): section headers and form labels.
- **Meta** (400, 10–11px, Geist Mono): timestamps, file sizes, image dimensions, keyboard hints, role tags, version strings.

**The Machine Facts Rule.** Anything a machine produced — timestamps, sizes, dimensions, keyboard hints, role tags, version strings — is set in Geist Mono. Human prose never is.

**The Loaded Weight Rule.** Only 400/500/600 are bundled. `font-bold` (700) is not a decision this system supports: it appears in roughly 54 places today and renders as browser-synthesized bold because no 700 file is loaded. Reach for 600.

**The 10px Floor Rule.** 10px and below belongs to mono metadata and pill labels. Prose bottoms out at 11px; body copy is 13px.

## Layout

A fixed desktop frame, not a fluid document. The window opens at 1200×800 and refuses to go below a 1000px floor (enforced in `style.css` and `tauri.conf.json`), so the layout is designed for a known canvas.

The shell is: a 52px navbar across the window tier, a 272px sidebar on the rail tier, a content column whose 44px header carries the context (breadcrumb plus tabs), and an optional 240px inspector on the rail tier. The inspector defaults open when the window is at least 1200px wide and then persists its state (`composables/inspector.ts:8`). Fixed widths on the frame mean the content column absorbs every extra pixel.

Density is set by role: list rows take 8px of vertical padding (6px in switchers and member lists), message rows take 2px, panel padding is 24–32px, and every form control is 36px tall. Flexbox does essentially all layout work; grid appears in five places. There are **no width breakpoints** anywhere in the application — the only media queries in the codebase are `prefers-reduced-motion` blocks.

Floating surfaces are sized to their job: dialogs 440px by default (560px for the quick switcher), the profile modal a 340px column, popovers 208–288px wide, with a `max-height` of 70vh (quick switcher) or 88vh (settings and profile).

**The Fixed Frame Rule.** The shell never reflows for narrow widths. New surfaces adapt by collapsing panels — the inspector toggles, the sidebar narrows its contents — not by adding a breakpoint.

**The Anchored Panel Rule.** Anything that floats lives in the native top layer: `<dialog>` with `showModal()` for modals, `popover="auto"` plus CSS anchor positioning for popovers, with a fixed-position fallback where the anchor API is unavailable. There are no document-level click-outside handlers in the app and there must not be: the top layer already owns dismissal.

**The Two-Window Rule.** Menus are 208–224px, panels 288px, dialogs 440–560px. A new floating surface picks the nearest existing width instead of inventing one.

## Elevation & Depth

Depth in this system is tonal, not optical. Two things separate surfaces: the tier ladder, and the inset hairline where two tiers meet. There are no drop shadows.

A dialog is legible because it sits on Raised Graphite behind a `black/60` scrim with a 2px blur — the scrim creates the separation that a shadow would otherwise fake. A popover is legible because Raised Graphite on Deep Slate is a real step in the ladder. The message composer, the hover action bar, and the toast stack all follow the same logic.

The class-level shadow vocabulary is gone. Dialogs, popovers, toasts, the composer, the cards and the hover action bar all separate by tier and the scrim alone, which is enough because each one already sits on a distinguishable tier. Two box-shadows survive inside `UserAvatar.vue` (a 2px/8px ring and a 4px/16px lift around the avatar image, plus a text-shadow on the initial letter): those serve legibility over banners and photos, not elevation.

### Shadow Vocabulary

- **Seam hairline** (`box-shadow: inset 0 -1px 0 0 rgba(255, 241, 226, 0.07)` / the `hairline-t|r|b|l` utilities): the only sanctioned box-shadow, used on all four sides of inputs and around floating panels.
- **Focus ring** (`box-shadow: 0 0 0 2px rgba(171, 89, 48, 0.6)`): state, not depth. Applied through the global `:focus-visible` rule with `outline: none`.
- **Legacy float** (`0 25px 50px -12px rgb(0 0 0 / 0.25)`, Tailwind `shadow-2xl`): incumbent only. Do not add new instances; remove on contact.

**The No-Shadow Rule.** If a panel needs a shadow to read as floating, the tier contrast is wrong — fix the tier or add the scrim, not the shadow.

**The Tier Ladder Rule.** Four tiers, always in this order of lightness, never a fifth, never a skipped step to make something "pop".

## Shapes

Quiet rectangles with one radius, circles only for people and counts.

A single 10px radius (`rounded-custom`) applies to panels, buttons, inputs, rows, tiles, and tab segments. Micro chips — keyboard hints and role tags — take 4px. Pills are pills. Nothing else has a corner treatment, because seams are inset hairlines and corners never need to compensate for a border.

The 8px family is gone: every `rounded-[8px]`, `rounded-lg`, `rounded-xl`, `rounded-2xl` and `rounded-3xl` folded into `rounded-custom` (10px). One tier survives below it — `rounded-md` (6px) on avatars and thumbnails, where a 10px radius on a 24px square would read as a lozenge.

**The One Radius Rule.** 10px for anything with a corner, 4px for micro chips, full for pills. A third radius is a bug, not a decision.

**The Circle Is a Person Rule.** Circles are reserved for avatars, presence dots, and status indicators. A rectangular surface never becomes a circle to look softer.

## Components

### Buttons

- **Shape:** 10px radius, 36px tall, 13px/500 label.
- **Primary:** Signal Copper fill, white label, 0 18–24px padding; hover moves to Signal Copper Deep. Exactly one primary action per surface.
- **Ghost:** no fill, Dust label, white on hover, 0 16px padding. Used for secondary actions and modal cancel.
- **Icon:** a 28px box with a 4px radius, Ash or Dust glyph, `hover:bg-white/10` and `hover:text-white`, and an `aria-label`. Row-level actions are revealed on hover with `opacity-0 group-hover:opacity-100`.
- **States:** focus is the 2px accent/60 ring with no layout shift; disabled drops to 50% opacity (40% in the composer, 30% on the send button — normalize to 50%), and disabled inputs also take `cursor: not-allowed`.
- **Drift:** five heights and five padding families exist today (`h-10`, `h-9`, `px-6 py-2.5`, `px-5 py-2`, `h-7 px-3`). The canonical is 36px, 13px/500.

### Inputs / Fields

- **Style:** 36px tall (28px for the inspector filter), Deep Slate fill, one composed inset seam (`shadow-[inset_0_0_0_1px_rgba(255,241,226,0.07)]`) instead of stacked hairlines, 10px radius, 13px Chalk value, 0 10px padding. Ash on Deep Slate now measures 5.05:1, so a placeholder is legible again — but a visible label with a hint line still beats placeholder-as-label.
- **Focus:** the global 2px Signal Copper/60 ring. Some surfaces instead swap a border color to `accent/50` (search fields, the inline message editor) — that is drift; the ring is the system's focus treatment.
- **Drift:** three search recipes coexist (QuickSwitcher, HomeMain, MemberList) with three fills, two heights and — on the member filter — a `border-white/20` focus with no accent at all. Canonical is the 36px Deep Slate well with the standard ring.

### Rows

- **Default:** Dust text on transparent, 8px/10px padding, 10px radius.
- **Hover:** `white/[0.03]` fill, Chalk text, 150ms. Nothing moves.
- **Active / selected:** `accent/15` fill, `accent/30` seam, Chalk text at medium weight. A solid accent is never a row background.
- **Unread:** a pill or a 6px dot. Four pill recipes exist today (solid accent at 9.5px bold, mono 10px, accent/20 tinted with `indigo-300`, and neutral `white/5`); the canonical is the solid accent pill with a mono label, and the neutral variant only where the accent is already on screen.
- **Selection:** a 1px copper edge (`.row-edge`) with Chalk text and no fill; the fill convention survives only for segmented tab segments and modal option cards.

### Tabs (segmented control)

- **Container:** 10px radius, 2px padding, 4px gap, `white/3` fill with a `white/5` seam — or `black/30` when it sits inside a panel.
- **Active tab:** `white/10` fill, Chalk text, medium weight. Inactive: Dust or Ash text.
- **No shadow** on the active segment; the `shadow-sm` currently there is legacy.

### Panels

- **Modal surface:** Raised Graphite, 10px radius, hairline seams, 24–32px padding, a 20px/600 Chalk title, and a footer on `black/20` with a top hairline and 16px/24px padding.
- **Popover surface:** Raised Graphite, 10px radius, hairline seams, 6–8px padding, 208–288px wide, anchored under its trigger.
- **Backdrop:** `black/60` with a 2px blur, and nothing else. The profile modal's `black/50` with no blur is drift.

### Message row (signature component)

The row that defines the product: a 36px circular avatar, the author's name at 13px/500 in the author's role color, a role tag as a 10px mono pill tinted by the role, an 11px mono Ash timestamp, and 13px body text.

- Grouped messages hide the header and keep `px-4 py-0.5` — 2px of vertical rhythm, because a busy conversation must stay scannable.
- Date separators are centered pills: 11px mono uppercase on `white/4` with a `white/5` seam.
- Every message carries its options behind **one `···` button** revealed on hover (opacity only) and on `focus-within`, opening a native `popover` menu anchored to its own trigger through a per-row custom property (`--msga`). The menu closes before it acts, so it never floats over the editor it just opened. One button per row instead of a bar of exposed icons is the difference between a quiet list and a toolbar per message.
- The message body currently renders `text-[#d5d9e2]` (`MessageContent.vue:6`) instead of Chalk — drift.

### Attachment card

- **Style:** Raised Graphite, 10px radius, hairline seams, 16px/12px padding, max-width 360px (400px for audio — normalize to 360px).
- **Content:** a 40px `accent/15` tile holding the file glyph, the filename at 13px Chalk, and size or dimensions at 11px mono Ash.
- **Media:** images keep a 16:9 cover with a bottom gradient bar carrying the filename and dimensions.
- **Hover:** `white/4` fill and the standard 1px lift, 200ms.

### Empty states

A tile of `white/4` at 10px radius, an icon at 32–40px in Ash, one 13px Dust line, and — when there is an action to take — a primary button. Tile sizes currently drift across 48, 56, 64 and 80px; normalize to 64px.

### Feedback

- **Toasts:** 340px wide, Raised Graphite, hairline seams, 12px/16px padding, a semantic seam (`emerald-500/40`, `red-500/40`, `white/8`), 13px/500 Chalk copy, bottom-right, in the top layer.
- **Spinners:** a 2px ring with a `white/10` track and an accent head.
- **Skeletons:** `white/3` blocks at the row's radius with `animate-pulse`.
- **Banners:** the full-width update banner sits on Raised Graphite with a bottom hairline and a 128px accent progress bar on a `white/8` track.

## Do's and Don'ts

### Do:

- **Do** build every new surface from the four tiers, in ladder order.
- **Do** separate with the `hairline-t|r|b|l` utilities; stacking them now composes a full frame without eating the focus ring.
- **Do** keep the 2px copper outline (`rgba(195, 127, 89, 0.85)`) on `:focus-visible`: the accent ring alone composites at ~2.1:1, below the 3:1 a focus indicator needs.
- **Do** give every panel, control, row and tile the same 10px radius.
- **Do** use `white/[0.03]` for list-row hover (the sidebar family normalized there) and the 1px copper edge for selection.
- **Do** keep the accent under ~10% of a screen, reserved for state and the single primary action.
- **Do** set machine facts in Geist Mono, human prose in Geist Sans, and reach for 600 rather than 700.
- **Do** keep transitions between 150ms and 200ms. Hover is a **tone change, never a displacement**: rows, cards and tiles do not move under the pointer, and a control that appears on hover fades in by opacity. Movement in a dense list reads as aggressive; a shift in tone reads as calm.
- **Do** keep the 2px `accent/60` focus ring visible on every interactive surface.
- **Do** separate a floating panel with its tier and the `black/60` scrim instead of a shadow.

### Don't:

- **Don't** add drop shadows. The class-level shadow vocabulary is gone: dialogs, popovers, toasts, the composer, the cards and the hover action bar separate by tier and the `black/60` scrim alone. The only surviving box-shadows are the inset seams and the two avatar image shadows in `UserAvatar.vue` (legibility over banners, not elevation).
- **Don't** use `font-bold` — 400/500/600 are the only loaded weights and 700 is synthesized by the browser.
- **Don't** give must-read body copy a tone below the Ash floor: Ash is the darkest text the system allows, and it measures 5.33:1 on Slate Ink, 5.05:1 on Deep Slate and 4.68:1 on Raised Graphite.
- **Don't** treat white-on-accent as a text surface for prose: the pair measures 5.00:1 on Signal Copper, so accent fills carry short, medium-weight labels and actions only.
- **Don't** paint a tier with the accent, or background a row with solid copper.
- **Don't** set text in the fill tone on a dark tier: `text-app-accent` measures 3.77:1 on Slate Ink. Text and links use `text-app-accentText` (5.83:1).
- **Don't** reach for an indigo, violet or blurple signal. The retired `#6366f1` sat 3.2° of hue from a competitor's brand colour, and the role-colour defaults carried that competitor's greyple (`#99aab5`). The palette is warm stone plus copper for exactly this reason.
- **Don't** reference the dead `app.border` / `app.borderSubtle` tokens; the seam token is `app.seam`, and the seam utilities are `hairline-*`.
- **Don't** reintroduce a colour literal where a token exists. The screen-share trio and the voice menu hardcoded `bg-[#1a1b1e]` (a different hex from Raised Graphite) and a competitor's blurple hover `bg-[#4752C4]`, the message body used `text-[#d5d9e2]`, and the `gray-200…500` family ran through three files; the selection tint was a neighbouring hue. All of it is now tokenised — keep it that way.
- **Don't** introduce a second radius: every `rounded-[8px]`, `rounded-lg`, `rounded-xl`, `rounded-2xl` and `rounded-3xl` folded into `rounded-custom`. `rounded-md` (6px) is the tile tier for avatars and thumbnails, and 4px is for micro chips — nothing else.
- **Don't** add width breakpoints — collapse a panel instead.
- **Don't** reintroduce a document-level click-outside handler for a top-layer panel.
- **Don't** animate anything on a loop for decoration: the voice status dot no longer pulses, and the typing indicator uses `animate-typing-dot` (a 2px rise with exponential easing) instead of `animate-bounce`.
- **Don't** render an affordance the product does not have; mock-only features stay out of the UI.
