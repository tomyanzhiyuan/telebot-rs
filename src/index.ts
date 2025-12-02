import { createBot, startBot } from "./bot/index.js";
import { scheduleNightlyReflections } from "./services/cron.js";
import { prisma } from "./db/client.js";

async function main(): Promise<void> {
  console.log("🤖 Telebot-RS: Emotionally Intelligent Relationship Bot");
  console.log("=========================================================\n");

  // Verify database connection
  try {
    await prisma.$connect();
    console.log("✅ Database connected");
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    process.exit(1);
  }

  // Create and start bot
  const bot = createBot();

  // Schedule nightly reflections
  scheduleNightlyReflections(bot);

  // Start the bot
  await startBot(bot);
}

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n[Shutdown] Received SIGINT, shutting down...");
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n[Shutdown] Received SIGTERM, shutting down...");
  await prisma.$disconnect();
  process.exit(0);
});

// Run
main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

