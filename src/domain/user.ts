import { prisma, type User } from "../db/client.js";

/**
 * Find or create a user by their Telegram user ID
 */
export async function findOrCreateUser(
  telegramUserId: bigint,
  displayName?: string
): Promise<User> {
  const existing = await prisma.user.findUnique({
    where: { telegramUserId },
  });

  if (existing) {
    return existing;
  }

  return prisma.user.create({
    data: {
      telegramUserId,
      displayName: displayName ?? null,
    },
  });
}

/**
 * Find a user by their Telegram user ID
 */
export async function findUserByTelegramId(
  telegramUserId: bigint
): Promise<User | null> {
  return prisma.user.findUnique({
    where: { telegramUserId },
  });
}

/**
 * Update user's display name
 */
export async function updateUserDisplayName(
  userId: string,
  displayName: string
): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data: { displayName },
  });
}

/**
 * Update user's timezone
 */
export async function updateUserTimezone(
  userId: string,
  timezone: string
): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data: { timezone },
  });
}

