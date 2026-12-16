// Zod schemas for /api/communities and /api/invites routes.

import { z } from 'zod';
import { shortName, longText, httpUrl, blankToNull } from '../lib/validation';

const nullableIconUrl = blankToNull(httpUrl);

export const createCommunitySchema = z.object({
    name: shortName(100),
    iconUrl: nullableIconUrl,
});

export const updateCommunitySchema = z.object({
    name: shortName(100).optional(),
    iconUrl: nullableIconUrl,
    description: longText(500).nullable().optional(),
});

export type CreateCommunityInput = z.infer<typeof createCommunitySchema>;
export type UpdateCommunityInput = z.infer<typeof updateCommunitySchema>;
