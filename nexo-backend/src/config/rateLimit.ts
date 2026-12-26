// Rate limiters for the endpoints most exposed to abuse: auth (credential
// stuffing / brute force) and invites (enumeration / spam joins), plus flood
// control for chat messages.

import { rateLimit } from 'express-rate-limit';

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many attempts, try again later', code: 'rate_limited' },
});

export const inviteLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many attempts, try again later', code: 'rate_limited' },
});

// Per-user attachment presign limit (keyed by user id, not IP, so shared
// networks/NATs don't share a bucket).
export const presignLimiter = rateLimit({
    windowMs: 60_000,
    limit: 20,
    keyGenerator: (req) => req.user!.id,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Rate limit exceeded. Try again in a minute.' },
});

// Per-user flood control for the send_message socket event, which
// express-rate-limit does not cover. Up to MESSAGE_BURST messages back to back,
// then one more every MESSAGE_REFILL_MS. Keyed by user id, so extra sockets or
// reconnecting add no allowance. In memory, like the voice roster: correct for
// a single replica.
const MESSAGE_BURST = 10;
const MESSAGE_REFILL_MS = 1000;

// Instant at which each user's full allowance is available again.
const messageAllowanceFullAt = new Map<string, number>();

export function takeMessageSlot(userId: string): boolean {
    const now = performance.now();
    const fullAt = Math.max(messageAllowanceFullAt.get(userId) ?? now, now);
    if (fullAt - now > (MESSAGE_BURST - 1) * MESSAGE_REFILL_MS) return false;
    messageAllowanceFullAt.set(userId, fullAt + MESSAGE_REFILL_MS);
    return true;
}

// Drop users whose allowance is full again so the map does not grow forever.
setInterval(() => {
    const now = performance.now();
    for (const [userId, fullAt] of messageAllowanceFullAt) {
        if (fullAt <= now) messageAllowanceFullAt.delete(userId);
    }
}, 60_000).unref();
