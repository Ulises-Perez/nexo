// Shared Prisma `select` shapes reused across services.

// The user-summary card shown for friends, members, DM partners etc.
export const USER_SUMMARY_SELECT = {
    id: true,
    username: true,
    tag: true,
    avatarUrl: true,
    status: true,
} as const;
