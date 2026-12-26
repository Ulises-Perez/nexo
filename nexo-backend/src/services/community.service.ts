import { prisma } from '../db/prisma';
import { Permissions, ALL_PERMISSIONS, requirePermission } from '../lib/permissions';
import {
    emitCommunityUpdated,
    emitMemberJoined,
    emitJoinCommunityRoom,
    evictFromCommunity,
    getIO,
    MemberJoinedPayload,
} from '../sockets/io';
import { collectAttachmentKeys, purgeAttachmentObjects } from '../lib/attachmentCleanup';
import { forbidden, notFound, badRequest, isPrismaError } from '../lib/errors';
import { generateInviteCode as createInviteCode } from '../lib/inviteCode';
import { USER_SUMMARY_SELECT } from '../lib/selects';
import type { CreateCommunityInput, UpdateCommunityInput } from '../schemas/community.schema';

export async function getUserCommunities(userId: string) {
    // The owner always gets a CommunityMember row too (see createCommunity
    // below), so membership alone covers owned communities — no separate
    // `ownerId` OR clause (and the index it would need) required.
    const communities = await prisma.community.findMany({
        where: {
            members: { some: { userId } },
        },
        relationLoadStrategy: 'join',
        include: {
            categories: {
                include: {
                    channels: {
                        orderBy: { order: 'asc' },
                    },
                },
                orderBy: { order: 'asc' },
            },
            roles: {
                orderBy: { position: 'desc' },
            },
            members: {
                where: { userId },
                include: {
                    roles: { select: { roleId: true, role: { select: { permissions: true } } } },
                },
            },
            _count: { select: { members: true } },
        },
        orderBy: { createdAt: 'asc' },
    });

    // Aggregate the user's effective permissions per community.
    return communities.map(({ members, ...community }) => {
        const myMember = members[0];
        const isOwner = community.ownerId === userId;
        const myRoleIds = myMember ? myMember.roles.map((mr) => mr.roleId) : [];
        let myPermissions = myMember
            ? myMember.roles.reduce((acc, mr) => acc | mr.role.permissions, 0)
            : 0;
        if (isOwner || (myPermissions & Permissions.ADMINISTRATOR)) {
            myPermissions = ALL_PERMISSIONS;
        }
        return { ...community, isOwner, myPermissions, myRoleIds, memberCount: community._count.members };
    });
}

export async function createCommunity(userId: string, data: CreateCommunityInput) {
    const newCommunity = await prisma.community.create({
        data: {
            name: data.name,
            iconUrl: data.iconUrl ?? null,
            ownerId: userId,
            members: {
                create: {
                    userId,
                    role: 'owner',
                },
            },
            categories: {
                create: {
                    name: 'General',
                    order: 0,
                    channels: {
                        create: {
                            name: 'general',
                            type: 'text',
                            order: 0,
                        },
                    },
                },
            },
        },
    });

    emitJoinCommunityRoom(userId, newCommunity.id);
    return newCommunity;
}

export async function updateCommunity(userId: string, communityId: string, data: UpdateCommunityInput) {
    await requirePermission(userId, communityId, 'MANAGE_COMMUNITY');

    // Zod's `.optional()` yields `undefined` for an absent key, and Prisma
    // skips undefined-valued keys, so `data` can be passed straight through.
    const updated = await prisma.community.update({
        where: { id: communityId },
        data,
    });

    emitCommunityUpdated(communityId, {
        type: 'community.updated',
        community: { id: updated.id, name: updated.name, iconUrl: updated.iconUrl, description: updated.description },
    });
    return updated;
}

export async function deleteCommunity(userId: string, communityId: string) {
    const community = await prisma.community.findUnique({ where: { id: communityId } });
    if (!community) throw notFound('Community not found');

    if (community.ownerId !== userId) {
        throw forbidden('Only the owner can delete the community');
    }

    const attachmentKeys = await collectAttachmentKeys({ communityId });

    await prisma.community.delete({ where: { id: communityId } });

    purgeAttachmentObjects(attachmentKeys);

    // Notify and evict connected members only after the delete has committed.
    getIO()?.to(`community:${communityId}`).emit('community_deleted', { communityId });
    getIO()?.in(`community:${communityId}`).socketsLeave(`community:${communityId}`);

    return { success: true };
}

export async function generateInviteCode(userId: string, communityId: string) {
    const community = await prisma.community.findUnique({ where: { id: communityId } });
    if (!community) throw notFound('Community not found');

    await requirePermission(userId, communityId, 'CREATE_INVITES');

    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const code = createInviteCode();
        try {
            await prisma.community.update({
                where: { id: communityId },
                data: { inviteCode: code },
            });
            return { inviteCode: code };
        } catch (err) {
            // Extremely unlikely collision on the unique inviteCode column; retry
            // with a fresh code up to maxAttempts before giving up.
            if (isPrismaError(err, 'P2002') && attempt < maxAttempts) continue;
            throw err;
        }
    }

    // Unreachable: the loop above always returns or throws.
    throw badRequest('Could not generate a unique invite code');
}

export async function joinCommunity(userId: string, code: string) {
    const community = await prisma.community.findUnique({ where: { inviteCode: code } });
    if (!community) throw notFound('Invalid or expired invite link');

    const ban = await prisma.communityBan.findUnique({
        where: {
            communityId_userId: {
                communityId: community.id,
                userId,
            },
        },
    });
    if (ban) throw forbidden('You are banned from this community');

    try {
        const newMember = await prisma.communityMember.create({
            data: {
                userId,
                communityId: community.id,
                role: 'member',
            },
            include: {
                user: { select: USER_SUMMARY_SELECT },
            },
        });

        const memberPayload: MemberJoinedPayload = {
            userId: newMember.userId,
            username: newMember.user.username,
            tag: newMember.user.tag,
            avatarUrl: newMember.user.avatarUrl,
            roles: [],
            isOwner: false,
        };
        emitJoinCommunityRoom(userId, community.id);
        emitMemberJoined(community.id, memberPayload);
    } catch (err) {
        // Already a member: idempotent join, no new socket/member events.
        if (!isPrismaError(err, 'P2002')) throw err;
    }

    return { success: true, communityId: community.id };
}

export async function getInviteInfo(code: string) {
    const community = await prisma.community.findUnique({
        where: { inviteCode: code },
        select: {
            id: true,
            name: true,
            iconUrl: true,
            _count: {
                select: { members: true },
            },
        },
    });

    if (!community) throw notFound('Invalid or expired invite link');
    return community;
}

export async function leaveCommunity(userId: string, communityId: string) {
    const community = await prisma.community.findUnique({ where: { id: communityId } });
    if (!community) throw notFound('Community not found');

    if (community.ownerId === userId) {
        throw badRequest('Owners cannot leave their own community');
    }

    const { count } = await prisma.communityMember.deleteMany({
        where: { userId, communityId },
    });
    if (count === 0) throw notFound('You are not a member of this community');

    // Same cleanup as a kick/ban: drops the cached send context, the voice
    // session and every channel/community room, so an open socket stops
    // receiving this community's messages.
    await evictFromCommunity(userId, communityId);

    return { success: true, message: 'Successfully left the community' };
}
