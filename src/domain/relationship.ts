import { nanoid } from "nanoid";
import { prisma, type Relationship, type User } from "../db/client.js";

const INVITE_TOKEN_EXPIRY_HOURS = 48;

/**
 * Create a new relationship for a user (they become user1)
 * Returns the relationship and an invite token for their partner
 */
export async function createRelationshipWithInvite(
  userId: string
): Promise<{ relationship: Relationship; inviteToken: string }> {
  const token = nanoid(12); // Short, URL-safe token
  const expiresAt = new Date(Date.now() + INVITE_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

  const relationship = await prisma.relationship.create({
    data: {
      user1Id: userId,
      inviteTokens: {
        create: {
          token,
          createdById: userId,
          expiresAt,
        },
      },
    },
  });

  return { relationship, inviteToken: token };
}

/**
 * Find a relationship for a user (as either user1 or user2)
 */
export async function findRelationshipForUser(
  userId: string
): Promise<(Relationship & { user1: User; user2: User | null }) | null> {
  return prisma.relationship.findFirst({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
    },
    include: {
      user1: true,
      user2: true,
    },
  });
}

/**
 * Join a relationship using an invite token
 */
export async function joinRelationshipWithToken(
  userId: string,
  token: string
): Promise<
  | { success: true; relationship: Relationship }
  | { success: false; error: string }
> {
  const inviteToken = await prisma.inviteToken.findUnique({
    where: { token },
    include: { relationship: true },
  });

  if (!inviteToken) {
    return { success: false, error: "Invalid invite token" };
  }

  if (inviteToken.usedAt) {
    return { success: false, error: "This invite has already been used" };
  }

  if (inviteToken.expiresAt < new Date()) {
    return { success: false, error: "This invite has expired" };
  }

  if (inviteToken.relationship.user1Id === userId) {
    return { success: false, error: "You can't join your own relationship!" };
  }

  if (inviteToken.relationship.user2Id) {
    return { success: false, error: "This relationship already has two partners" };
  }

  // Join the relationship and mark token as used
  const [relationship] = await prisma.$transaction([
    prisma.relationship.update({
      where: { id: inviteToken.relationshipId },
      data: { user2Id: userId },
    }),
    prisma.inviteToken.update({
      where: { id: inviteToken.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { success: true, relationship };
}

/**
 * Get the partner user in a relationship
 */
export async function getPartner(
  relationship: Relationship,
  userId: string
): Promise<User | null> {
  const partnerId =
    relationship.user1Id === userId ? relationship.user2Id : relationship.user1Id;

  if (!partnerId) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: partnerId },
  });
}

/**
 * Get all active relationships (both users present)
 */
export async function getAllActiveRelationships(): Promise<
  (Relationship & { user1: User; user2: User })[]
> {
  const relationships = await prisma.relationship.findMany({
    where: {
      user2Id: { not: null },
    },
    include: {
      user1: true,
      user2: true,
    },
  });

  // Filter out any where user2 is null (TypeScript narrowing)
  return relationships.filter(
    (r): r is Relationship & { user1: User; user2: User } => r.user2 !== null
  );
}

/**
 * Generate a new invite token for an existing relationship
 */
export async function regenerateInviteToken(
  relationshipId: string,
  userId: string
): Promise<string> {
  const token = nanoid(12);
  const expiresAt = new Date(Date.now() + INVITE_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

  await prisma.inviteToken.create({
    data: {
      token,
      relationshipId,
      createdById: userId,
      expiresAt,
    },
  });

  return token;
}

