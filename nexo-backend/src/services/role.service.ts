import { prisma } from '../db/prisma';
import {
    ALL_PERMISSIONS,
    requireMember,
    requirePermission,
    getHighestRolePosition,
    canManageMember,
    canManageRole,
    MemberContext,
} from '../lib/permissions';
import { emitCommunityUpdated } from '../sockets/io';
import { forbidden, notFound } from '../lib/errors';
import type { CreateRoleInput, UpdateRoleInput } from '../schemas/role.schema';

// Masks out any bit outside the known permission set. Zod already guarantees
// a non-negative integer (or undefined -> defaults to 0/no permissions).
function sanitizePermissions(permissions: number | undefined): number {
    return (permissions ?? 0) & ALL_PERMISSIONS;
}

// A non-owner can only add or remove permissions they hold themselves, so that
// managing a lower role never gives anyone more than the actor already has.
// Owners and administrators hold every bit.
function assertCanChangePermissions(ctx: MemberContext, before: number, after: number): void {
    if ((before ^ after) & ~ctx.permissions) {
        throw forbidden('You can only grant or revoke permissions you have');
    }
}

export async function getRoles(userId: string, communityId: string) {
    await requireMember(userId, communityId);

    return prisma.role.findMany({
        where: { communityId },
        orderBy: { position: 'desc' },
        include: { _count: { select: { members: true } } },
    });
}

export async function createRole(userId: string, communityId: string, input: CreateRoleInput) {
    const ctx = await requirePermission(userId, communityId, 'MANAGE_ROLES');

    const perms = sanitizePermissions(input.permissions);
    assertCanChangePermissions(ctx, 0, perms);

    const data = { communityId, name: input.name, color: input.color ?? null, permissions: perms };

    // The owner's new roles go on top. Anyone else's go to the bottom: they
    // stay below the creator's highest role (so the creator can manage them)
    // and never outrank an existing role.
    let role;
    if (ctx.isOwner) {
        const lastRole = await prisma.role.findFirst({
            where: { communityId },
            orderBy: { position: 'desc' },
        });
        role = await prisma.role.create({ data: { ...data, position: (lastRole?.position ?? -1) + 1 } });
    } else {
        [, role] = await prisma.$transaction([
            prisma.role.updateMany({ where: { communityId }, data: { position: { increment: 1 } } }),
            prisma.role.create({ data: { ...data, position: 0 } }),
        ]);
    }

    emitCommunityUpdated(communityId, {
        type: 'role.created',
        role: { id: role.id, name: role.name, color: role.color, permissions: role.permissions, position: role.position },
    });
    return role;
}

export async function updateRole(userId: string, communityId: string, roleId: string, input: UpdateRoleInput) {
    const ctx = await requirePermission(userId, communityId, 'MANAGE_ROLES');

    const role = await prisma.role.findFirst({ where: { id: roleId, communityId } });
    if (!role) {
        throw notFound('Role not found');
    }

    const actorHighest = await getHighestRolePosition(ctx.memberId);
    if (!canManageRole(ctx, actorHighest, role.position)) {
        throw forbidden('You can only edit roles below your highest role');
    }

    // Zod's `.optional()` yields `undefined` for an absent key, and Prisma
    // skips undefined-valued keys, so the input can be spread directly;
    // only `permissions` needs to be sanitized and checked.
    const data = { ...input };
    if (input.permissions !== undefined) {
        data.permissions = sanitizePermissions(input.permissions);
        assertCanChangePermissions(ctx, role.permissions, data.permissions);
    }

    const updated = await prisma.role.update({ where: { id: roleId }, data });

    emitCommunityUpdated(communityId, {
        type: 'role.updated',
        role: { id: updated.id, name: updated.name, color: updated.color, permissions: updated.permissions, position: updated.position },
    });
    return updated;
}

export async function deleteRole(userId: string, communityId: string, roleId: string) {
    const ctx = await requirePermission(userId, communityId, 'MANAGE_ROLES');

    const role = await prisma.role.findFirst({ where: { id: roleId, communityId } });
    if (!role) {
        throw notFound('Role not found');
    }

    const actorHighest = await getHighestRolePosition(ctx.memberId);
    if (!canManageRole(ctx, actorHighest, role.position)) {
        throw forbidden('You can only delete roles below your highest role');
    }

    await prisma.role.delete({ where: { id: roleId } });

    emitCommunityUpdated(communityId, { type: 'role.deleted', roleId });
    return { success: true };
}

// PUT /api/communities/:id/members/:userId/roles — replace a member's roles
export async function setMemberRoles(
    userId: string,
    communityId: string,
    targetUserId: string,
    roleIds: string[]
) {
    const ctx = await requirePermission(userId, communityId, 'MANAGE_ROLES');

    const member = await prisma.communityMember.findUnique({
        where: { userId_communityId: { userId: targetUserId, communityId } },
        include: { community: { select: { ownerId: true } } },
    });
    if (!member) {
        throw notFound('Member not found');
    }

    // Hierarchy: nobody edits the owner's roles, a non-owner cannot edit
    // their own roles, and the target must sit below the actor.
    if (targetUserId === userId && !ctx.isOwner) {
        throw forbidden('You cannot change your own roles');
    }

    const targetIsOwner = member.community.ownerId === targetUserId;
    const [actorHighest, targetHighest] = await Promise.all([
        getHighestRolePosition(ctx.memberId),
        getHighestRolePosition(member.id),
    ]);

    if (!canManageMember(ctx, actorHighest, targetIsOwner, targetHighest)) {
        throw forbidden('You can only manage members below your highest role');
    }

    // Every role assigned must belong to this community...
    const validRoles = await prisma.role.findMany({
        where: { id: { in: roleIds }, communityId },
        select: { id: true, position: true },
    });

    // ...and sit below the actor's highest role.
    const tooHigh = validRoles.find((r) => !canManageRole(ctx, actorHighest, r.position));
    if (tooHigh) {
        throw forbidden('You can only assign roles below your highest role');
    }

    const validRoleIds = validRoles.map((r) => r.id);

    await prisma.$transaction([
        prisma.memberRole.deleteMany({ where: { memberId: member.id } }),
        prisma.memberRole.createMany({
            data: validRoleIds.map((roleId) => ({ memberId: member.id, roleId })),
        }),
    ]);

    emitCommunityUpdated(communityId, { type: 'member.roles', userId: targetUserId, roleIds: validRoleIds });
    return { success: true, roleIds: validRoleIds };
}
