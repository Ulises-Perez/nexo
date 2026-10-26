import { computed, toValue, type MaybeRefOrGetter } from 'vue';

// Dark card/modal surface the accent-tinted text usually sits on (app.elevated).
const DEFAULT_SURFACE = '#1a1e24';
// Fallback name color when the accent is too low-contrast against the surface.
const DEFAULT_NAME_COLOR = '#ffffff';
// Minimum WCAG contrast ratio for the accent to be used as readable text.
const MIN_TEXT_CONTRAST = 3;

interface RGB {
    r: number;
    g: number;
    b: number;
}

// Parses #RGB / #RRGGBB into 0-255 channels. Returns null for anything invalid
// (so callers can fall back gracefully on garbage or empty input).
function parseHex(hex: string | null | undefined): RGB | null {
    if (!hex) return null;
    let value = hex.trim().replace(/^#/, '');
    if (value.length === 3) value = [...value].map(c => c + c).join('');
    if (value.length !== 6) return null;
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return null;
    return { r, g, b };
}

// Standard WCAG relative luminance (sRGB -> linear -> weighted sum).
function relativeLuminance({ r, g, b }: RGB): number {
    const channel = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// WCAG contrast ratio between two colors (>= 1).
function contrastRatio(a: RGB, b: RGB): number {
    const la = relativeLuminance(a);
    const lb = relativeLuminance(b);
    const lighter = Math.max(la, lb);
    const darker = Math.min(la, lb);
    return (lighter + 0.05) / (darker + 0.05);
}

const SURFACE_RGB = parseHex(DEFAULT_SURFACE) ?? { r: 26, g: 30, b: 36 };

/**
 * Guards user-chosen accent colors against unreadable combinations.
 *
 * - `nameColor`: the accent when it has enough contrast against the surface,
 *   otherwise a safe fallback (#fff by default) — so a pale/white accent never
 *   makes the username vanish on the dark card.
 * - `accentButtonStyle`: a button background of the accent (or a default indigo)
 *   paired with a label color (#fff or #111) chosen by the accent's luminance,
 *   so the button label stays legible on any accent.
 */
export function useReadableAccent(accent: MaybeRefOrGetter<string | null | undefined>) {
    const accentRgb = computed(() => parseHex(toValue(accent)));

    const nameColor = computed(() => {
        const rgb = accentRgb.value;
        if (!rgb) return DEFAULT_NAME_COLOR;
        return contrastRatio(rgb, SURFACE_RGB) >= MIN_TEXT_CONTRAST
            ? `#${toHex(rgb)}`
            : DEFAULT_NAME_COLOR;
    });

    const nameStyle = computed(() => ({ color: nameColor.value }));

    const accentButtonStyle = computed(() => {
        const rgb = accentRgb.value;
        if (!rgb) {
            // Default brand accent (app.accent) with white label.
            return { backgroundColor: '#6366f1', color: '#ffffff' };
        }
        // Pick the label color that contrasts best with the accent background.
        const labelColor = relativeLuminance(rgb) > 0.45 ? '#111111' : '#ffffff';
        return { backgroundColor: `#${toHex(rgb)}`, color: labelColor };
    });

    return { nameColor, nameStyle, accentButtonStyle };
}

// Re-serializes parsed channels so shorthand (#abc) and casing normalize.
function toHex({ r, g, b }: RGB): string {
    const pad = (n: number) => n.toString(16).padStart(2, '0');
    return `${pad(r)}${pad(g)}${pad(b)}`;
}
