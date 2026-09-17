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

// Resuelve la comunidad a la que pertenece un canal (null para canales DM)
export async function getCommunityIdOfChannel(channelId: string): Promise<string | null> {
    const channel = await prisma.channel.findUnique({
        where: { id: channelId },
        select: { category: { select: { communityId: true } } }
    });
    return channel?.category?.communityId ?? null;
}

// Access-check + delivery target for send_message, collapsed into a single
// query (one lookup covers both DM participants and community membership).
export type SendContext =
    | { kind: 'dm'; userAId: string; userBId: string }
    | { kind: 'community'; communityId: string };

// This is on the hottest paths in the app (every message send, every
// join_channel/GET messages), so a valid result is cached briefly in memory
// to skip the DB round trip on consecutive calls. Only VALID contexts are
// cached (never null/denied), so someone freshly added to a channel isn't
// stuck failing for the TTL window. Trade-off: someone removed from a
// channel can still send/access it for up to SEND_CONTEXT_TTL_MS afterwards.
const sendContextCache = new Map<string, { ctx: SendContext; expiresAt: number }>();
const SEND_CONTEXT_TTL_MS = 30_000;

// Periodic purge of expired entries — without this the Map grows unbounded
// (one entry per userId:channelId pair ever seen), since reads only skip
// expired entries instead of deleting them.
const SEND_CONTEXT_PURGE_INTERVAL_MS = 5 * 60_000;
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of sendContextCache) {
        if (entry.expiresAt <= now) sendContextCache.delete(key);
    }
}, SEND_CONTEXT_PURGE_INTERVAL_MS).unref();

// Drops every cached context of a user (keys are `${userId}:${channelId}`) so
// a kicked/banned member cannot keep sending/accessing for the remaining TTL.
export function invalidateSendContext(userId: string): void {
    const prefix = `${userId}:`;
    for (const key of sendContextCache.keys()) {
        if (key.startsWith(prefix)) sendContextCache.delete(key);
    }
}

export async function getChannelSendContext(userId: string, channelId: string): Promise<SendContext | null> {
    const cacheKey = `${userId}:${channelId}`;
    const cached = sendContextCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.ctx;

    const channel = await prisma.channel.findUnique({
        where: { id: channelId },
        select: {
            type: true,
            conversation: { select: { userAId: true, userBId: true } },
            category: {
                select: {
                    communityId: true,
                    community: { select: { members: { where: { userId }, select: { userId: true } } } }
                }
            }
        }
    });
    if (!channel) return null;

    let ctx: SendContext | null = null;
    if (channel.type === 'dm') {
        const conv = channel.conversation;
        if (conv && (conv.userAId === userId || conv.userBId === userId)) {
            ctx = { kind: 'dm', userAId: conv.userAId, userBId: conv.userBId };
        }
    } else {
        const communityId = channel.category?.communityId;
        if (communityId && (channel.category?.community?.members?.length ?? 0) > 0) {
            ctx = { kind: 'community', communityId };
        }
    }

    if (ctx) sendContextCache.set(cacheKey, { ctx, expiresAt: Date.now() + SEND_CONTEXT_TTL_MS });
    return ctx;
}

// `getChannelSendContext` only ever encodes membership (DM participant or
// community member) — it never adds a stricter, send-specific check on top —
// so a plain access check (join_channel, GET messages) can reuse the exact
// same cached lookup instead of a second cache/query path.
export const getChannelAccessContext = getChannelSendContext;

