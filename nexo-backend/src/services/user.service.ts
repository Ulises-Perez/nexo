import { z } from 'zod';
import { prisma } from '../db/prisma';
import { getIO } from '../sockets/io';
import { conflict, isPrismaError, notFound } from '../lib/errors';
import { USER_SUMMARY_SELECT } from '../lib/selects';
import { getFriendIds, getCommunityIds } from '../lib/social';
import type { updateMeSchema, addConnectionSchema } from '../schemas/user.schema';

const MAX_CONNECTIONS_PER_USER = 10;

const ME_SELECT = {
    id: true,
    username: true,
    tag: true,
    email: true,
    avatarUrl: true,
    status: true,
    bio: true,
    bannerUrl: true,
    bannerColor: true,
    accentColor: true,
    pronouns: true,
    customStatus: true,
    screenSharePrefs: true,
    createdAt: true,
    connections: {
        orderBy: { createdAt: 'asc' as const },
        select: {
            id: true,
            platform: true,
            name: true,
            url: true,
        },
    },
};

const PUBLIC_SELECT = {
    id: true,
    username: true,
    tag: true,
    avatarUrl: true,
    status: true,
    bio: true,
    bannerUrl: true,
    bannerColor: true,
    accentColor: true,
    pronouns: true,
    customStatus: true,
    createdAt: true,
    connections: {
        orderBy: { createdAt: 'asc' as const },
        select: { id: true, platform: true, name: true, url: true },
    },
};

export async function getMe(userId: string) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        relationLoadStrategy: 'join',
        select: ME_SELECT,
    });

    if (!user) {
        throw notFound('User not found');
    }

    return user;
}

// Fields that are broadcast to communities/friends via `user_updated`. The
// screen-share preference is private (ME_SELECT only) and never part of
// this list, so a preference-only PATCH can skip the broadcast entirely.
const PUBLIC_PATCH_KEYS = [
    'username',
    'avatarUrl',
    'bannerUrl',
    'bannerColor',
    'accentColor',
    'bio',
    'pronouns',
    'customStatus',
] as const;

export async function updateMe(userId: string, input: z.infer<typeof updateMeSchema>) {
    let user;
    try {
        user = await prisma.user.update({
            where: { id: userId },
            data: input,
            select: ME_SELECT,
        });
    } catch (err) {
        if (isPrismaError(err, 'P2002')) {
            throw conflict('Username is already taken');
        }
        throw err;
    }

    // Zod maps an absent PATCH key to `undefined`, so key presence here is
    // exactly "this PATCH touched a publicly-broadcast field" — no extra
    // read or before/after diff needed.
    const touchesPublic = PUBLIC_PATCH_KEYS.some((k) => input[k] !== undefined);

    // Propagate the profile change in real time to communities, friends and
    // the user's own sessions. Skipped entirely for a preference-only PATCH:
    // saves both room-lookup queries and the broadcast.
    const io = getIO();
    if (io && touchesPublic) {
        const payload = {
            user: {
                id: user.id,
                username: user.username,
                tag: user.tag,
                avatarUrl: user.avatarUrl,
                bio: user.bio,
                bannerUrl: user.bannerUrl,
                bannerColor: user.bannerColor,
                accentColor: user.accentColor,
                pronouns: user.pronouns,
                customStatus: user.customStatus,
            },
        };

        const [communityIds, friendIds] = await Promise.all([
            getCommunityIds(userId),
            getFriendIds(userId),
        ]);

        // One multi-room emit instead of a loop of emits: with the Redis
        // adapter every io.to() is a publish, so batching matters.
        const rooms = new Set<string>([`user:${userId}`]);
        communityIds.forEach((id) => rooms.add(`community:${id}`));
        friendIds.forEach((id) => rooms.add(`user:${id}`));
        io.to(Array.from(rooms)).emit('user_updated', payload);
    }

    return user;
}

export async function search(userId: string, query: string) {
    // Exact username#tag lookup (e.g. "brocoli#xY3k")
    if (query.includes('#')) {
        const [uname, tag] = query.split('#');
        const user = await prisma.user.findFirst({
            where: { username: uname, tag, id: { not: userId } },
            select: USER_SUMMARY_SELECT,
        });

        if (user) {
            return [user];
        }
    }

    // Partial, case-insensitive username match.
    return prisma.user.findMany({
        where: {
            username: { contains: query, mode: 'insensitive' },
            id: { not: userId },
        },
        select: USER_SUMMARY_SELECT,
        take: 20,
    });
}

export async function getById(targetId: string) {
    const user = await prisma.user.findUnique({
        where: { id: targetId },
        select: PUBLIC_SELECT,
    });

    if (!user) {
        throw notFound('User not found');
    }

    return user;
}

export async function addConnection(userId: string, input: z.infer<typeof addConnectionSchema>) {
    return prisma.$transaction(async (tx) => {
        const count = await tx.userConnection.count({ where: { userId } });
        if (count >= MAX_CONNECTIONS_PER_USER) {
            throw conflict(`You can have at most ${MAX_CONNECTIONS_PER_USER} connections`);
        }

        return tx.userConnection.create({
            data: {
                userId,
                platform: input.platform,
                name: input.name,
                url: input.url,
            },
            select: { id: true, platform: true, name: true, url: true },
        });
    });
}

export async function removeConnection(userId: string, connectionId: string) {
    const connection = await prisma.userConnection.findUnique({
        where: { id: connectionId },
        select: { id: true, userId: true },
    });

    // 404 whether it doesn't exist or belongs to someone else.
    if (!connection || connection.userId !== userId) {
        throw notFound('Connection not found');
    }

    await prisma.userConnection.delete({ where: { id: connectionId } });

    return { ok: true };
}

export async function getMutualFriends(userId: string, targetId: string) {
    const [myFriendIds, targetFriendIds] = await Promise.all([
        getFriendIds(userId),
        getFriendIds(targetId),
    ]);

    const targetSet = new Set(targetFriendIds);
    const mutualIds = myFriendIds.filter((fid) => targetSet.has(fid) && fid !== userId && fid !== targetId);

    if (mutualIds.length === 0) return [];

    return prisma.user.findMany({
        where: { id: { in: mutualIds } },
        select: USER_SUMMARY_SELECT,
    });
}

export async function getMutualCommunities(userId: string, targetId: string) {
    const [myCommunityIds, targetCommunityIds] = await Promise.all([
        getCommunityIds(userId),
        getCommunityIds(targetId),
    ]);

    const targetSet = new Set(targetCommunityIds);
    const mutualCommunityIds = myCommunityIds.filter((cid) => targetSet.has(cid));

    if (mutualCommunityIds.length === 0) return [];

    return prisma.community.findMany({
        where: { id: { in: mutualCommunityIds } },
        select: { id: true, name: true, iconUrl: true },
    });
}

// One round-trip for a user's profile card (profile + both "in common"
// lists), used by the DM profile card in the client: 3 Prisma queries run in
// parallel here, where the network cost between them is negligible, instead
// of the client paying 3 separate round-trips each with the same fixed
// latency cost.
export async function getProfileCard(userId: string, targetId: string) {
    const [user, mutualFriends, mutualCommunities] = await Promise.all([
        prisma.user.findUnique({ where: { id: targetId }, select: PUBLIC_SELECT }),
        getMutualFriends(userId, targetId),
        getMutualCommunities(userId, targetId),
    ]);

    if (!user) {
        throw notFound('User not found');
    }

    return { user, mutualFriends, mutualCommunities };
}
