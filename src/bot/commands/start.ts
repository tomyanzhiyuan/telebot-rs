import { type Context, Composer } from "grammy";
import { findOrCreateUser } from "../../domain/user.js";
import {
  createRelationshipWithInvite,
  findRelationshipForUser,
  joinRelationshipWithToken,
} from "../../domain/relationship.js";

const composer = new Composer();

const BOT_USERNAME = process.env.BOT_USERNAME ?? "your_bot";

/**
 * /start command - handles both new user registration and invite token joining
 *
 * Usage:
 * - /start              → New user registration + relationship creation
 * - /start <token>      → Join existing relationship via invite link
 */
composer.command("start", async (ctx: Context) => {
  const telegramUser = ctx.from;
  if (!telegramUser) {
    await ctx.reply("Something went wrong. Please try again.");
    return;
  }

  const telegramUserId = BigInt(telegramUser.id);
  const displayName = telegramUser.first_name ?? undefined;

  // Find or create the user
  const user = await findOrCreateUser(telegramUserId, displayName);
  console.log(`[Start] User: ${user.id} (Telegram: ${telegramUserId})`);

  // Check if this is a deep link with an invite token
  const messageText = ctx.message?.text ?? "";
  const parts = messageText.split(" ");
  const inviteToken = parts[1]; // /start <token>

  if (inviteToken) {
    // Joining via invite link
    await handleInviteJoin(ctx, user.id, inviteToken);
    return;
  }

  // Check if user already has a relationship
  const existingRelationship = await findRelationshipForUser(user.id);

  if (existingRelationship) {
    if (existingRelationship.user2Id) {
      // Already in a complete relationship
      const partnerName =
        existingRelationship.user1Id === user.id
          ? existingRelationship.user2?.displayName ?? "your partner"
          : existingRelationship.user1?.displayName ?? "your partner";

      await ctx.reply(
        `👋 Welcome back! You're connected with ${partnerName}.\n\n` +
          `Use these commands to check in:\n` +
          `• /win <text> — Share a small win\n` +
          `• /goal <text> — Set a goal\n` +
          `• /mood <1-5> <text> — Log your mood\n\n` +
          `Your partner will receive a reflection about your day tonight! 💙`
      );
    } else {
      // Waiting for partner to join
      const inviteLink = `https://t.me/${BOT_USERNAME}?start=${existingRelationship.id}`;
      await ctx.reply(
        `👋 Welcome back! You're waiting for your partner to join.\n\n` +
          `Share this link with them:\n${inviteLink}\n\n` +
          `Once they join, you can both start checking in!`
      );
    }
    return;
  }

  // New user without a relationship - create one and generate invite
  const { inviteToken: newToken } = await createRelationshipWithInvite(user.id);
  const inviteLink = `https://t.me/${BOT_USERNAME}?start=${newToken}`;

  await ctx.reply(
    `👋 Hi ${displayName ?? "there"}! Welcome to your relationship companion.\n\n` +
      `I'll help you and your partner stay connected, even from far away.\n\n` +
      `📱 *Step 1: Invite your partner*\n` +
      `Share this link with them:\n\`${inviteLink}\`\n\n` +
      `Once they join, you'll both be able to:\n` +
      `• Log small wins and goals\n` +
      `• Share how you're feeling\n` +
      `• Receive daily reflections about each other's day\n\n` +
      `Waiting for your partner to join... 💙`,
    { parse_mode: "Markdown" }
  );
});

/**
 * Handle joining a relationship via invite token
 */
async function handleInviteJoin(
  ctx: Context,
  userId: string,
  token: string
): Promise<void> {
  const result = await joinRelationshipWithToken(userId, token);

  if (!result.success) {
    await ctx.reply(
      `❌ Couldn't join: ${result.error}\n\n` +
        `If you need a new invite, ask your partner to send /invite.`
    );
    return;
  }

  await ctx.reply(
    `🎉 You're connected! Welcome to your shared space.\n\n` +
      `You can now check in with:\n` +
      `• /win <text> — Share a small win\n` +
      `• /goal <text> — Set a goal\n` +
      `• /mood <1-5> <text> — Log your mood\n\n` +
      `Every night, you'll both receive a reflection about each other's day.\n\n` +
      `Let's stay close, even from far away. 💙`
  );
}

/**
 * /invite command - generate a new invite link
 */
composer.command("invite", async (ctx: Context) => {
  const telegramUser = ctx.from;
  if (!telegramUser) {
    await ctx.reply("Something went wrong. Please try again.");
    return;
  }

  const telegramUserId = BigInt(telegramUser.id);
  const user = await findOrCreateUser(telegramUserId);
  const relationship = await findRelationshipForUser(user.id);

  if (!relationship) {
    await ctx.reply("You don't have a relationship set up yet. Use /start first!");
    return;
  }

  if (relationship.user2Id) {
    await ctx.reply(
      "You're already connected with your partner! No need for a new invite. 💙"
    );
    return;
  }

  // Generate new invite token
  const { inviteToken } = await createRelationshipWithInvite(user.id);
  const inviteLink = `https://t.me/${BOT_USERNAME}?start=${inviteToken}`;

  await ctx.reply(
    `📱 Here's a fresh invite link for your partner:\n\`${inviteLink}\`\n\n` +
      `This link expires in 48 hours.`,
    { parse_mode: "Markdown" }
  );
});

export { composer as startCommands };

