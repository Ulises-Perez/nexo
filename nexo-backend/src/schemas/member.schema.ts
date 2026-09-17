// Zod schemas for community member/ban routes.

import { z } from 'zod';
import { uuid, longText, blankToNull } from '../lib/validation';

export const banMemberSchema = z.object({
    userId: uuid,
    // Absent, null or blank all collapse to "no reason".
    reason: blankToNull(longText(200), { collapseUndefined: true }),
});
