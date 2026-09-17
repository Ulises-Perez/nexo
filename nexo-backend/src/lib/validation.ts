// Shared zod primitives composed by every src/schemas/*.schema.ts file.
// Keeping these in one place avoids duplicated regexes across schemas.

import { z } from 'zod';

export const uuid = z.string().uuid();

export const username = z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_]{3,30}$/, 'Username must be 3-30 chars, letters, numbers or underscore');

export const email = z.string().trim().toLowerCase().email().max(254);

// bcrypt truncates at 72 bytes.
export const password = z.string().min(8).max(72);

export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const httpUrl = z
    .string()
    .trim()
    .url()
    .max(500)
    .refine((u) => /^https?:\/\//i.test(u), 'Must be http(s)');

export const nullableHttpUrl = httpUrl.nullable();

export const shortName = (max = 100) => z.string().trim().min(1).max(max);

export const longText = (max: number) => z.string().trim().max(max);

export const idParam = z.object({ id: uuid });

// Collapses '' and null to null. By default an absent key (undefined) passes
// through unchanged, so Prisma's update `data` skips the field entirely
// (PATCH semantics: "not sent" means "leave untouched"). Pass
// `{ collapseUndefined: true }` for a create-only field where "not sent"
// should also mean "no value" instead of "leave untouched".
export function blankToNull<T extends z.ZodTypeAny>(
    schema: T,
    opts: { collapseUndefined: true }
): z.ZodType<z.infer<T> | null>;
export function blankToNull<T extends z.ZodTypeAny>(
    schema: T,
    opts?: { collapseUndefined?: false }
): z.ZodType<z.infer<T> | null | undefined>;
export function blankToNull<T extends z.ZodTypeAny>(
    schema: T,
    opts: { collapseUndefined?: boolean } = {}
) {
    return z
        .union([schema, z.literal(''), z.null()])
        .optional()
        .transform((v): z.infer<T> | null | undefined => {
            if (v === undefined) return opts.collapseUndefined ? null : undefined;
            if (v === null || v === '') return null;
            return v as z.infer<T>;
        });
}
