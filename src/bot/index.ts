import { Bot } from "grammy";
import { startCommands } from "./commands/start.js";
import { checkinCommands } from "./commands/checkin.js";

/**
 * Create and configure the Telegram bot
 */
export function createBot(): Bot {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN environment variable is required");
  }

  const bot = new Bot(token);

  // Register command handlers
  bot.use(startCommands);
  bot.use(checkinCommands);

  // Log all errors
  bot.catch((err) => {
    console.error("[Bot] Error:", err);
  });

  // Log incoming messages (development)
  if (process.env.NODE_ENV === "development") {
    bot.on("message", (ctx, next) => {
      console.log(
        `[Bot] Message from ${ctx.from?.id}: ${ctx.message?.text?.substring(0, 50)}`
      );
      return next();
    });
  }

  return bot;
}

/**
 * Start the bot with long polling
 */
export async function startBot(bot: Bot): Promise<void> {
  console.log("[Bot] Starting...");

  // Set up commands menu
  await bot.api.setMyCommands([
    { command: "start", description: "Start the bot / View status" },
    { command: "win", description: "Log a small win" },
    { command: "goal", description: "Set a goal" },
    { command: "mood", description: "Log your mood (1-5)" },
    { command: "status", description: "Check relationship status" },
    { command: "invite", description: "Generate invite link" },
    { command: "help", description: "Show help" },
  ]);

  // Start polling
  await bot.start({
    onStart: (info) => {
      console.log(`[Bot] Started as @${info.username}`);
    },
  });
}

export { Bot };

