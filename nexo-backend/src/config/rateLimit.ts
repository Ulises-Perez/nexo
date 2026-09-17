// Rate limiters for the endpoints most exposed to abuse: auth (credential
// stuffing / brute force) and invites (enumeration / spam joins).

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
