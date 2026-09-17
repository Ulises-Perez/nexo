import { prisma } from '../db/prisma';
import {
    requirePermission,
    getHighestRolePosition,
    canManageMember,
    MemberContext,
} from '../lib/permissions';
import { emitCommunityUpdated, emitMemberUnbanned, emitRemovedFromCommunity } from '../sockets/io';
import { badRequest, conflict, forbidden, isPrismaError, notFound } from '../lib/errors';
import { USER_SUMMARY_SELECT } from '../lib/selects';

export async function getMembers(userId: string, communityId: string) {
    // One query instead of three (membership check + members list + owner
    // lookup): the owner id and member list come off the same community row,
    // and membership is derived from that same list instead of a separate
    // findUnique.
    const community = await prisma.community.findUnique({
        where: { id: communityId },
        select: {
            ownerId: true,
            members: {
                select: {
                    id: true,
                    userId: true,
                    joinedAt: true,
                    user: { select: USER_SUMMARY_SELECT },
                    roles: {
                        select: {
                            role: { select: { id: true, name: true, color: true, position: true, permissions: true } },
                        },
                    },
                },
                orderBy: { joinedAt: 'asc' },
            },
        },
    });
    // Same error for "no such community" and "not a member": a non-member
    // must not learn whether a community id exists.
    if (!community?.members.some((m) => m.userId === userId)) {
        throw forbidden('You are not a member of this community');
    }

    return community.members.map((m) => ({
        id: m.id,
        userId: m.userId,
        joinedAt: m.joinedAt,
        isOwner: m.userId === community.ownerId,
        user: m.user,
        roles: m.roles.map((mr) => mr.role).sort((a, b) => b.position - a.position),
    }));
}

// Shared kick/ban preamble: community lookup, owner/self checks, target
// member lookup and hierarchy check. Ban is the only caller that allows a
// non-member target (banned pre-emptively; they have no roles, highest -1).
async function assertCanModerate(
    ctx: MemberContext,
    communityId: string,
    userId: string,
    targetUserId: string,
    action: 'kick' | 'ban',
    allowMissingTarget: boolean
) {
    const community = await prisma.community.findUnique({ where: { id: communityId } });
    if (!community) {
        throw notFound('Community not found');
    }

    if (targetUserId === community.ownerId) {
        throw badRequest(`Cannot ${action} the community owner`);
    }
    if (targetUserId === userId) {
        throw badRequest(`You cannot ${action} yourself`);
    }

    const targetMember = await prisma.communityMember.findUnique({
        where: { userId_communityId: { userId: targetUserId, communityId } },
        select: { id: true },
    });
    if (!targetMember && !allowMissingTarget) {
        throw notFound('Member not found');
    }

    const [actorHighest, targetHighest] = await Promise.all([
        getHighestRolePosition(ctx.memberId),
        targetMember ? getHighestRolePosition(targetMember.id) : Promise.resolve(-1),
    ]);
    if (!canManageMember(ctx, actorHighest, false, targetHighest)) {
        throw forbidden(`You can only ${action} members below your highest role`);
    }
}

// DELETE /api/communities/:id/members/:userId — kick a member
export async function kickMember(userId: string, communityId: string, targetUserId: string) {
    const ctx = await requirePermission(userId, communityId, 'KICK_MEMBERS');
    await assertCanModerate(ctx, communityId, userId, targetUserId, 'kick', false);

    await prisma.communityMember.delete({
        where: { userId_communityId: { userId: targetUserId, communityId } },
    });

    await emitRemovedFromCommunity(targetUserId, communityId, 'kick');
    emitCommunityUpdated(communityId, { type: 'member.removed', userId: targetUserId });
    return { success: true };
}

// POST /api/communities/:id/bans — ban a user (kicks them if they are a member)
export async function banMember(
    userId: string,
    communityId: string,
    targetUserId: string,
    reason: string | null
) {
    const ctx = await requirePermission(userId, communityId, 'BAN_MEMBERS');
    await assertCanModerate(ctx, communityId, userId, targetUserId, 'ban', true);

    try {
        await prisma.$transaction(async (tx) => {
            const existingBan = await tx.communityBan.findUnique({
                where: { communityId_userId: { communityId, userId: targetUserId } },
                select: { id: true },
            });
            if (existingBan) {
                throw conflict('Already banned');
            }

            await tx.communityBan.create({
                data: { communityId, userId: targetUserId, reason, bannedById: userId },
            });
            await tx.communityMember.deleteMany({ where: { userId: targetUserId, communityId } });
        });
    } catch (err) {
        if (isPrismaError(err, 'P2002')) {
            throw conflict('Already banned');
        }
        throw err;
    }

    await emitRemovedFromCommunity(targetUserId, communityId, 'ban');
    emitCommunityUpdated(communityId, { type: 'member.removed', userId: targetUserId });
    return { success: true };
}

export async function getBans(userId: string, communityId: string) {
    await requirePermission(userId, communityId, 'BAN_MEMBERS');

    return prisma.communityBan.findMany({
        where: { communityId },
        include: {
            user: { select: { id: true, username: true, tag: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
    });
}

// DELETE /api/communities/:id/bans/:userId — remove a ban
export async function unbanMember(userId: string, communityId: string, targetUserId: string) {
    await requirePermission(userId, communityId, 'BAN_MEMBERS');

    const { count } = await prisma.communityBan.deleteMany({
        where: { communityId, userId: targetUserId },
    });
    if (count === 0) {
        throw notFound('Ban not found');
    }

    // Inform the unbanned user so their client can react (informational only)
    emitMemberUnbanned(targetUserId, communityId);

    return { success: true };
}
