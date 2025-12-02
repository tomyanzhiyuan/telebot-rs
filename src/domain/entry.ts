import { prisma, type Entry } from "../db/client.js";

export type EntryType = "win" | "goal" | "mood";

/**
 * Create a new entry (win, goal, or mood check-in)
 */
export async function createEntry(params: {
  relationshipId: string;
  userId: string;
  type: EntryType;
  text: string;
  moodScore?: number;
}): Promise<Entry> {
  return prisma.entry.create({
    data: {
      relationshipId: params.relationshipId,
      userId: params.userId,
      type: params.type,
      text: params.text,
      moodScore: params.moodScore ?? null,
    },
  });
}

/**
 * Get entries for a user in a relationship within a time window
 */
export async function getEntriesForUser(params: {
  relationshipId: string;
  userId: string;
  since: Date;
}): Promise<Entry[]> {
  return prisma.entry.findMany({
    where: {
      relationshipId: params.relationshipId,
      userId: params.userId,
      createdAt: { gte: params.since },
    },
    orderBy: { createdAt: "asc" },
  });
}

/**
 * Get all entries for a relationship within a time window
 */
export async function getEntriesForRelationship(params: {
  relationshipId: string;
  since: Date;
}): Promise<Entry[]> {
  return prisma.entry.findMany({
    where: {
      relationshipId: params.relationshipId,
      createdAt: { gte: params.since },
    },
    orderBy: { createdAt: "asc" },
  });
}

/**
 * Get the latest mood entry for a user
 */
export async function getLatestMood(params: {
  relationshipId: string;
  userId: string;
}): Promise<Entry | null> {
  return prisma.entry.findFirst({
    where: {
      relationshipId: params.relationshipId,
      userId: params.userId,
      type: "mood",
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Group entries by type
 */
export function groupEntriesByType(entries: Entry[]): {
  wins: Entry[];
  goals: Entry[];
  moods: Entry[];
} {
  return {
    wins: entries.filter((e) => e.type === "win"),
    goals: entries.filter((e) => e.type === "goal"),
    moods: entries.filter((e) => e.type === "mood"),
  };
}

/**
 * Get the average mood score from mood entries
 */
export function getAverageMood(moods: Entry[]): number | null {
  const scores = moods
    .map((m) => m.moodScore)
    .filter((s): s is number => s !== null);

  if (scores.length === 0) {
    return null;
  }

  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

/**
 * Get the latest mood score
 */
export function getLatestMoodScore(moods: Entry[]): number | null {
  const sorted = [...moods].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );
  return sorted[0]?.moodScore ?? null;
}

