import cron from "node-cron";
import { Bot } from "grammy";
import { getAllActiveRelationships } from "../domain/relationship.js";
import { getEntriesForUser } from "../domain/entry.js";
import { generatePartnerReflection, formatEntrySummary } from "./reflection.js";

const NIGHTLY_CRON = process.env.NIGHTLY_CRON ?? "0 21 * * *"; // Default: 9 PM daily

/**
 * Send nightly reflections to all active relationships
 */
export async function sendNightlyReflections(bot: Bot): Promise<void> {
  console.log("[Cron] Starting nightly reflections...");

  const relationships = await getAllActiveRelationships();
  console.log(`[Cron] Found ${relationships.length} active relationship(s)`);

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000); // Last 24 hours

  for (const relationship of relationships) {
    try {
      await sendReflectionsForRelationship(bot, relationship, since);
    } catch (error) {
      console.error(
        `[Cron] Error processing relationship ${relationship.id}:`,
        error
      );
    }
  }

  console.log("[Cron] Nightly reflections complete");
}

async function sendReflectionsForRelationship(
  bot: Bot,
  relationship: Awaited<ReturnType<typeof getAllActiveRelationships>>[number],
  since: Date
): Promise<void> {
  const { user1, user2 } = relationship;

  // Get entries for both users
  const [user1Entries, user2Entries] = await Promise.all([
    getEntriesForUser({
      relationshipId: relationship.id,
      userId: user1.id,
      since,
    }),
    getEntriesForUser({
      relationshipId: relationship.id,
      userId: user2.id,
      since,
    }),
  ]);

  console.log(
    `[Cron] Relationship ${relationship.id}: ` +
      `User1 (${user1.displayName ?? user1.id}): ${formatEntrySummary(user1Entries)}, ` +
      `User2 (${user2.displayName ?? user2.id}): ${formatEntrySummary(user2Entries)}`
  );

  // Generate and send reflections
  // User1 gets reflection about User2's day
  // User2 gets reflection about User1's day
  const [reflection1, reflection2] = await Promise.all([
    generatePartnerReflection({ partner: user2, entries: user2Entries }),
    generatePartnerReflection({ partner: user1, entries: user1Entries }),
  ]);

  // Send to both users
  await Promise.all([
    sendReflectionMessage(bot, user1.telegramUserId, reflection1),
    sendReflectionMessage(bot, user2.telegramUserId, reflection2),
  ]);
}

async function sendReflectionMessage(
  bot: Bot,
  telegramUserId: bigint,
  reflection: string
): Promise<void> {
  const message = `🌙 *Evening reflection*\n\n${reflection}`;

  try {
    await bot.api.sendMessage(telegramUserId.toString(), message, {
      parse_mode: "Markdown",
    });
    console.log(`[Cron] Sent reflection to user ${telegramUserId}`);
  } catch (error) {
    console.error(`[Cron] Failed to send to ${telegramUserId}:`, error);
  }
}

/**
 * Schedule the nightly reflection job
 */
export function scheduleNightlyReflections(bot: Bot): void {
  console.log(`[Cron] Scheduling nightly reflections with pattern: ${NIGHTLY_CRON}`);

  cron.schedule(NIGHTLY_CRON, async () => {
    await sendNightlyReflections(bot);
  });

  console.log("[Cron] Nightly reflection job scheduled");
}

/**
 * Run reflections manually (for testing)
 */
export async function runReflectionsNow(bot: Bot): Promise<void> {
  console.log("[Cron] Running reflections manually...");
  await sendNightlyReflections(bot);
}

