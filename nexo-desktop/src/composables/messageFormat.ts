// Formatting helpers for the message timeline. Extracted from MessageList.vue
// so the row-building pass in useMessageRows.ts can reuse them without
// duplicating logic, and so MessageList's template no longer calls them
// per-row (that work is precomputed once per message instead).

// Mismo límite que el backend (lib/attachments.ts): rechaza los mensajes más
// largos y descarta sin avisar las ediciones.
export const MAX_MESSAGE_LENGTH = 4000;

// Timestamp-based: avoid re-parsing the same createdAt string twice when the
// caller already has both messages' parsed timestamps at hand.
export const isSameDayMs = (t1: number, t2: number): boolean => {
    const d1 = new Date(t1);
    const d2 = new Date(t2);
    return d1.getFullYear() === d2.getFullYear()
        && d1.getMonth() === d2.getMonth()
        && d1.getDate() === d2.getDate();
};

export const isTimeDiffLargeMs = (t1: number, t2: number): boolean => {
    return Math.abs(t1 - t2) > 5 * 60 * 1000; // 5 minutos
};

// Module-level Intl.DateTimeFormat instances: constructing a formatter is
// the expensive part (locale/options resolution), not the .format() call —
// building one per row (the old per-call toLocale*() usage) redid that work
// for every message. Same locale/options as before, so output is unchanged.
const timeFormatter = new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' });
const longDateFormatter = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDateFormatter = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });

// 'Hoy'/'Ayer' label for a timestamp, or null when it's neither (caller falls
// back to a full date). Shared by formatDateSeparator/formatTimestamp.
const dayLabel = (ms: number): 'Hoy' | 'Ayer' | null => {
    const now = Date.now();
    if (isSameDayMs(ms, now)) return 'Hoy';
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (isSameDayMs(ms, yesterday.getTime())) return 'Ayer';
    return null;
};

export const formatDateSeparator = (dateStr: string): string => {
    const ms = Date.parse(dateStr);
    return dayLabel(ms) ?? formatLongDate(dateStr);
};

// Full "day month year" date, e.g. member-since/created-at displays.
// Shared by DMUserCard.vue and UserProfileModal.vue.
export const formatLongDate = (dateStr: string): string => {
    return longDateFormatter.format(new Date(dateStr));
};

export const formatTimestamp = (dateStr: string): string => {
    const ms = Date.parse(dateStr);
    const date = new Date(ms);
    const time = timeFormatter.format(date);

    const label = dayLabel(ms);
    if (label) return `${label} a las ${time}`;

    return `${shortDateFormatter.format(date)} ${time}`;
};

// Compact HH:mm used for the hover timestamp shown on grouped rows (avatar
// column is collapsed, so the full "Hoy a las..." label would not fit).
export const formatCompactTime = (ms: number): string => {
    return timeFormatter.format(new Date(ms));
};

// Deterministic string hash (djb2-ish), shared by every "pick a color/gradient
// from the username" spot in the app (this file, useUserBanner.ts, UserAvatar.vue).
export const hashString = (value: string): number => {
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
        hash = value.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
};

export const getUsernameColor = (username: string): string => {
    const colors = [
        '#e74c8b', '#e8a52e', '#43b581', '#5865f2', '#ed4245',
        '#f47b67', '#9b59b6', '#1abc9c', '#e67e22', '#3498db',
        '#2ecc71', '#e91e63', '#ff7043', '#ab47bc', '#26c6da',
    ];
    return colors[Math.abs(hashString(username)) % colors.length];
};
