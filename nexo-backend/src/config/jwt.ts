// Single source of truth for the JWT signing secret. Fails fast at import
// time (server startup) instead of on the first request that needs it.
const secret = process.env.JWT_SECRET;
if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
}

export const JWT_SECRET = secret;
