import { prisma } from '../db/prisma';
import { forbidden } from './errors';

// Bitfield de permisos por comunidad
export const Permissions = {
    ADMINISTRATOR:    1 << 0, // Acceso total (todos los permisos)
    MANAGE_COMMUNITY: 1 << 1, // Editar nombre/icono/descripción de la comunidad
    MANAGE_CHANNELS:  1 << 2, // Crear/editar/eliminar canales y categorías
    MANAGE_ROLES:     1 << 3, // Crear/editar/eliminar roles y asignarlos
    KICK_MEMBERS:     1 << 4, // Expulsar miembros
    BAN_MEMBERS:      1 << 5, // Banear/desbanear miembros
    MANAGE_MESSAGES:  1 << 6, // Eliminar mensajes de otros
    CREATE_INVITES:   1 << 7, // Generar códigos de invitación
} as const;

export const ALL_PERMISSIONS = Object.values(Permissions).reduce((a, b) => a | b, 0);

export interface MemberContext {
    memberId: string;
    isOwner: boolean;
    permissions: number;
}

// Obtiene la membresía del usuario en la comunidad con sus permisos agregados (OR de roles).
// El dueño siempre tiene todos los permisos. Devuelve null si no es miembro.
export async function getMemberContext(userId: string, communityId: string): Promise<MemberContext | null> {
    const member = await prisma.communityMember.findUnique({
        where: { userId_communityId: { userId, communityId } },
        include: {
            community: { select: { ownerId: true } },
            roles: { include: { role: { select: { permissions: true } } } }
        }
    });

    if (!member) return null;

    const isOwner = member.community.ownerId === userId;
    let permissions = member.roles.reduce((acc, mr) => acc | mr.role.permissions, 0);

    if (isOwner || (permissions & Permissions.ADMINISTRATOR)) {
        permissions = ALL_PERMISSIONS;
    }

    return { memberId: member.id, isOwner, permissions };
}

export function hasPermission(ctx: MemberContext | null, flag: number): boolean {
    if (!ctx) return false;
    if (ctx.isOwner) return true;
    return (ctx.permissions & flag) === flag;
}

// Fetches the actor's membership context, throwing when they're not a member
// of the community. Every permission check below builds on this.
export async function requireMember(userId: string, communityId: string): Promise<MemberContext> {
    const ctx = await getMemberContext(userId, communityId);
    if (!ctx) {
        throw forbidden('You are not a member of this community');
    }
    return ctx;
}

// requireMember + a specific permission flag. `flag` is a Permissions key
// name, reused verbatim in the error message (e.g. "Missing permission: BAN_MEMBERS"),
// matching every existing call site's message format.
export async function requirePermission(
    userId: string,
    communityId: string,
    flag: keyof typeof Permissions
): Promise<MemberContext> {
    const ctx = await requireMember(userId, communityId);
    if (!hasPermission(ctx, Permissions[flag])) {
        throw forbidden(`Missing permission: ${flag}`);
    }
    return ctx;
}

// Highest role position held by a member (-1 when the member has no roles).
// Used for hierarchy checks: an actor can only act on roles/members strictly
// below their own highest role, unless they are the community owner.
export async function getHighestRolePosition(memberId: string): Promise<number> {
    const top = await prisma.memberRole.findFirst({
        where: { memberId },
        orderBy: { role: { position: 'desc' } },
        select: { role: { select: { position: true } } }
    });
    return top?.role.position ?? -1;
}

// Whether `actor` may kick/ban/re-role a target member.
export function canManageMember(
    actor: MemberContext,
    actorHighest: number,
    targetIsOwner: boolean,
    targetHighest: number
): boolean {
    if (targetIsOwner) return false;
    if (actor.isOwner) return true;
    return targetHighest < actorHighest;
}

// Whether `actor` may edit/delete/assign a role at `rolePosition`.
export function canManageRole(actor: MemberContext, actorHighest: number, rolePosition: number): boolean {
    if (actor.isOwner) return true;
    return rolePosition < actorHighest;
}

// Whether `userId` can access `channelId`: DM channels require being one of the
// two conversation participants; community channels require membership.
// Deliberately does NOT catch DB errors: a transient failure (e.g. Postgres
// restarting) must propagate instead of being mistaken for "access denied".
export async function isUserMemberOfChannel(userId: string, channelId: string): Promise<boolean> {
    const channel = await prisma.channel.findUnique({
        where: { id: channelId },
        include: {
            category: {
                include: {
                    community: {
                        include: {
                            members: {
                                where: { userId }
                            }
                        }
                    }
                }
            }
        }
    });

    if (!channel) return false;

    if (channel.type === 'dm') {
        const conversation = await prisma.conversation.findUnique({
            where: { channelId },
            select: { userAId: true, userBId: true }
        });
        if (!conversation) return false;
        return conversation.userAId === userId || conversation.userBId === userId;
    }

    return channel.category?.community?.members?.some(m => m.userId === userId) ?? false;
}

// Resuelve la comunidad a la que pertenece un canal (null para canales DM)
export async function getCommunityIdOfChannel(channelId: string): Promise<string | null> {
    const channel = await prisma.channel.findUnique({
        where: { id: channelId },
        select: { category: { select: { communityId: true } } }
    });
    return channel?.category?.communityId ?? null;
}

