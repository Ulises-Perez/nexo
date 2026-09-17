// A user's social graph: friend ids and community ids, each derived from the
// same "find rows where I'm a participant, map to the other side" shape.

import { prisma } from '../db/prisma';

export async function getFriendIds(userId: string): Promise<string[]> {
    const friendships = await prisma.friendship.findMany({
        where: { OR: [{ userAId: userId }, { userBId: userId }] },
        select: { userAId: true, userBId: true },
    });
    return friendships.map((f) => (f.userAId === userId ? f.userBId : f.userAId));
}

export async function getCommunityIds(userId: string): Promise<string[]> {
    const memberships = await prisma.communityMember.findMany({
        where: { userId },
        select: { communityId: true },
    });
    return memberships.map((m) => m.communityId);
}
