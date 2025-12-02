import { type Context, Composer } from "grammy";
import { findUserByTelegramId } from "../../domain/user.js";
import { findRelationshipForUser, getPartner } from "../../domain/relationship.js";
import { createEntry, type EntryType } from "../../domain/entry.js";

const composer = new Composer();

/**
 * Check if user is in an active relationship
 * Returns user and relationship if valid, sends error message if not
 */
async function validateUserAndRelationship(ctx: Context): Promise<{
  user: NonNullable<Awaited<ReturnType<typeof findUserByTelegramId>>>;
  relationship: NonNullable<Awaited<ReturnType<typeof findRelationshipForUser>>>;
} | null> {
  const telegramUser = ctx.from;
  if (!telegramUser) {
    await ctx.reply("Something went wrong. Please try again.");
    return null;
  }

  const user = await findUserByTelegramId(BigInt(telegramUser.id));
  if (!user) {
    await ctx.reply("Please use /start first to set up your account!");
    return null;
  }

  const relationship = await findRelationshipForUser(user.id);
  if (!relationship) {
    await ctx.reply(
      "You need to be in a relationship first!\n" +
        "Use /start to create one or join via an invite link."
    );
    return null;
  }

  if (!relationship.user2Id) {
    await ctx.reply(
      "Your partner hasn't joined yet!\n" +
        "Use /invite to get a link to share with them."
    );
    return null;
  }

  return { user, relationship };
}

/**
 * Create an entry and send confirmation
 */
async function createAndConfirm(
  ctx: Context,
  userId: string,
  relationshipId: string,
  type: EntryType,
  text: string,
  moodScore?: number
): Promise<void> {
  await createEntry({
    relationshipId,
    userId,
    type,
    text,
    ...(moodScore !== undefined && { moodScore }),
  });

  const confirmations: Record<EntryType, string> = {
    win: `🏆 Win logged! "${text}"\n\nYour partner will see this in their evening reflection.`,
    goal: `🎯 Goal set! "${text}"\n\nRooting for you! 💪`,
    mood: `${getMoodEmoji(moodScore ?? 3)} Mood logged: ${moodScore}/5${text ? ` — "${text}"` : ""}\n\nTake care of yourself. 💙`,
  };

  await ctx.reply(confirmations[type]);
}

function getMoodEmoji(score: number): string {
  const emojis = ["😢", "😔", "😐", "🙂", "😊"];
  return emojis[Math.min(Math.max(score - 1, 0), 4)] ?? "😐";
}

/**
 * /win <text> - Log a small win
 */
composer.command("win", async (ctx: Context) => {
  const result = await validateUserAndRelationship(ctx);
  if (!result) return;

  const { user, relationship } = result;

  const messageText = ctx.message?.text ?? "";
  const text = messageText.replace(/^\/win\s*/i, "").trim();

  if (!text) {
    await ctx.reply(
      "What's your win? 🏆\n\n" +
        "Usage: /win <text>\n" +
        "Example: /win Finished that report I've been putting off"
    );
    return;
  }

  await createAndConfirm(ctx, user.id, relationship.id, "win", text);
});

/**
 * /goal <text> - Set a goal for today/tomorrow
 */
composer.command("goal", async (ctx: Context) => {
  const result = await validateUserAndRelationship(ctx);
  if (!result) return;

  const { user, relationship } = result;

  const messageText = ctx.message?.text ?? "";
  const text = messageText.replace(/^\/goal\s*/i, "").trim();

  if (!text) {
    await ctx.reply(
      "What's your goal? 🎯\n\n" +
        "Usage: /goal <text>\n" +
        "Example: /goal Go for a 20-minute walk"
    );
    return;
  }

  await createAndConfirm(ctx, user.id, relationship.id, "goal", text);
});

/**
 * /mood <1-5> [text] - Log your mood
 */
composer.command("mood", async (ctx: Context) => {
  const result = await validateUserAndRelationship(ctx);
  if (!result) return;

  const { user, relationship } = result;

  const messageText = ctx.message?.text ?? "";
  const args = messageText.replace(/^\/mood\s*/i, "").trim();

  if (!args) {
    await ctx.reply(
      "How are you feeling? Rate 1-5\n\n" +
        "Usage: /mood <1-5> [optional context]\n" +
        "Example: /mood 4 Had a good meeting today\n\n" +
        "1 = struggling, 5 = great"
    );
    return;
  }

  // Parse mood score and optional text
  const match = args.match(/^([1-5])(?:\s+(.*))?$/);

  if (!match) {
    await ctx.reply(
      "Please rate your mood from 1-5.\n\n" +
        "Example: /mood 3 Just an okay day\n\n" +
        "1 = struggling, 5 = great"
    );
    return;
  }

  const moodScore = parseInt(match[1]!, 10);
  const text = match[2]?.trim() ?? "";

  await createAndConfirm(
    ctx,
    user.id,
    relationship.id,
    "mood",
    text,
    moodScore
  );
});

/**
 * /status - Check relationship status and recent entries
 */
composer.command("status", async (ctx: Context) => {
  const result = await validateUserAndRelationship(ctx);
  if (!result) return;

  const { user, relationship } = result;
  const partner = await getPartner(relationship, user.id);

  const partnerName = partner?.displayName ?? "your partner";
  const yourName = user.displayName ?? "you";

  await ctx.reply(
    `💙 *Relationship Status*\n\n` +
      `You: ${yourName}\n` +
      `Partner: ${partnerName}\n\n` +
      `Connected since: ${relationship.createdAt.toLocaleDateString()}\n\n` +
      `Commands:\n` +
      `• /win <text> — Share a win\n` +
      `• /goal <text> — Set a goal\n` +
      `• /mood <1-5> — Log mood`,
    { parse_mode: "Markdown" }
  );
});

/**
 * /help - Show available commands
 */
composer.command("help", async (ctx: Context) => {
  await ctx.reply(
    `💙 *Relationship Companion*\n\n` +
      `Stay connected with your partner through daily check-ins.\n\n` +
      `*Commands:*\n` +
      `• /win <text> — Log a small win\n` +
      `• /goal <text> — Set a goal\n` +
      `• /mood <1-5> [text] — Log your mood\n` +
      `• /status — Check your relationship\n` +
      `• /invite — Generate invite link\n\n` +
      `Every night, you'll both receive a reflection about each other's day. 🌙`,
    { parse_mode: "Markdown" }
  );
});

export { composer as checkinCommands };

