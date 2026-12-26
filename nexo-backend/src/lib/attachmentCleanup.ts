// Deletes the R2 objects backing attachments whose owning message/channel/
// category/community is being removed. Two-step by design: collect the keys
// BEFORE the Prisma delete (Attachment rows cascade away with their
// message), then purge the R2 objects AFTER the delete succeeds — a failed
// purge must never block or roll back the delete itself.

import { prisma } from '../db/prisma';
import { getAllowedCdnPrefixes } from './attachments';

export type AttachmentScope =
    | { channelId: string }
    | { categoryId: string }
    | { communityId: string }
    | { messageId: string };

const DELETE_BATCH_SIZE = 100;

// Legacy rows (created before objectKey was tracked) only have `url`. This
// mirrors validateAttachmentInput's derivation: the part of the url after a
// matched allowed CDN prefix IS the R2 key.
function deriveKeyFromUrl(url: string): string | null {
    for (const prefix of getAllowedCdnPrefixes()) {
        if (url.startsWith(prefix)) {
            const key = url.slice(prefix.length);
            return key.startsWith('attachments/') ? key : null;
        }
    }
    return null;
}

function whereForScope(scope: AttachmentScope) {
    if ('messageId' in scope) {
        return { messageId: scope.messageId };
    }
    if ('channelId' in scope) {
        return { message: { channelId: scope.channelId } };
    }
    if ('categoryId' in scope) {
        return { message: { channel: { categoryId: scope.categoryId } } };
    }
    return { message: { channel: { category: { communityId: scope.communityId } } } };
}

// Returns the object keys of every attachment inside the scope, deriving the
// key from `url` when `objectKey` is null (legacy rows). Callers run this
// before a Prisma delete that would cascade the Attachment rows away, so a
// lookup failure here must not block the delete: log and return no keys
// (the purge afterwards then simply has nothing to do).
export async function collectAttachmentKeys(scope: AttachmentScope): Promise<string[]> {
    try {
        const attachments = await prisma.attachment.findMany({
            where: whereForScope(scope),
            select: { objectKey: true, url: true },
        });

        const keys: string[] = [];
        for (const att of attachments) {
            const key = att.objectKey ?? deriveKeyFromUrl(att.url);
            if (key) keys.push(key);
        }
        return keys;
    } catch (error) {
        console.error('[AttachmentCleanup] Error collecting attachment keys:', error);
        return [];
    }
}

// Every url an object key can be served from.
function urlsForKeys(keys: string[]): string[] {
    return getAllowedCdnPrefixes().flatMap((prefix) => keys.map((key) => `${prefix}${key}`));
}

// Whether any of these keys already backs something owned by another user: a
// message attachment, or a profile/community image (banners go through the
// same upload flow). Stops a user from attaching someone else's file.
export async function hasKeysOwnedByOthers(keys: string[], userId: string): Promise<boolean> {
    const urls = urlsForKeys(keys);
    const [attachment, user, community] = await Promise.all([
        prisma.attachment.findFirst({
            where: {
                OR: [{ objectKey: { in: keys } }, { url: { in: urls } }],
                message: { userId: { not: userId } },
            },
            select: { id: true },
        }),
        prisma.user.findFirst({
            where: { id: { not: userId }, OR: [{ bannerUrl: { in: urls } }, { avatarUrl: { in: urls } }] },
            select: { id: true },
        }),
        prisma.community.findFirst({
            where: { ownerId: { not: userId }, iconUrl: { in: urls } },
            select: { id: true },
        }),
    ]);
    return !!(attachment || user || community);
}

// Drops the keys something still points at, so purging one message never
// breaks another message, a banner, an avatar or a community icon.
async function withoutReferencedKeys(keys: string[]): Promise<string[]> {
    const urls = urlsForKeys(keys);
    const [attachments, users, communities] = await Promise.all([
        prisma.attachment.findMany({
            where: { OR: [{ objectKey: { in: keys } }, { url: { in: urls } }] },
            select: { objectKey: true, url: true },
        }),
        prisma.user.findMany({
            where: { OR: [{ bannerUrl: { in: urls } }, { avatarUrl: { in: urls } }] },
            select: { bannerUrl: true, avatarUrl: true },
        }),
        prisma.community.findMany({ where: { iconUrl: { in: urls } }, select: { iconUrl: true } }),
    ]);

    const referenced = new Set<string | null>();
    for (const a of attachments) referenced.add(a.objectKey).add(deriveKeyFromUrl(a.url));
    for (const u of users) {
        if (u.bannerUrl) referenced.add(deriveKeyFromUrl(u.bannerUrl));
        if (u.avatarUrl) referenced.add(deriveKeyFromUrl(u.avatarUrl));
    }
    for (const c of communities) if (c.iconUrl) referenced.add(deriveKeyFromUrl(c.iconUrl));

    return keys.filter((key) => !referenced.has(key));
}

// Fire-and-forget: batches keys to the upload worker's delete endpoint.
// Never throws — callers use this after their own delete has already
// succeeded, so a purge failure only leaves orphaned R2 objects behind (the
// worker's scheduled cron also sweeps expired upload tokens separately).
export function purgeAttachmentObjects(keys: string[]): void {
    if (keys.length === 0) return;

    const workerUrl = process.env.UPLOAD_WORKER_URL?.trim().replace(/\/+$/, '');
    const workerSecret = process.env.UPLOAD_WORKER_SECRET;
    if (!workerUrl || !workerSecret) {
        console.warn('[AttachmentCleanup] UPLOAD_WORKER_URL/UPLOAD_WORKER_SECRET not set: skipping R2 purge.');
        return;
    }

    for (let i = 0; i < keys.length; i += DELETE_BATCH_SIZE) {
        void purgeBatch(keys.slice(i, i + DELETE_BATCH_SIZE), workerUrl, workerSecret);
    }
}

async function purgeBatch(keys: string[], workerUrl: string, workerSecret: string): Promise<void> {
    try {
        // If this lookup fails nothing is purged: an orphaned object is
        // recoverable, a deleted one is not.
        const batch = await withoutReferencedKeys([...new Set(keys)]);
        if (batch.length === 0) return;

        const res = await globalThis.fetch(`${workerUrl}/api/upload/delete`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${workerSecret}`,
            },
            body: JSON.stringify({ keys: batch }),
        });
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            console.error(`[AttachmentCleanup] purge batch failed (${res.status}): ${text}`);
        }
    } catch (error) {
        console.error('[AttachmentCleanup] purge batch request failed:', error);
    }
}
