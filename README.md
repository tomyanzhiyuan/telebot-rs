# Telebot-RS 💙

An emotionally intelligent Telegram bot for long-distance couples. Stay connected through daily check-ins and receive warm, supportive reflections about each other's day.

## Features

- **Lightweight Check-ins**: Log wins, goals, and moods with simple commands
- **Partner Reflections**: Receive nightly summaries about your partner's day
- **Privacy-First**: Only processes what you explicitly send
- **Low Friction**: Infers context from your Telegram ID — no extra setup

## Quick Start

### 1. Prerequisites

- Node.js 18+
- A Telegram bot token (from [@BotFather](https://t.me/BotFather))

### 2. Setup

```bash
# Clone and install
git clone <your-repo>
cd telebot-rs
npm install

# Create environment file
cp env.example .env
# Edit .env with your TELEGRAM_BOT_TOKEN

# Initialize database
npm run db:push

# Start development server
npm run dev
```

### 3. Environment Variables

Create a `.env` file:

```env
# Required
TELEGRAM_BOT_TOKEN=your_bot_token_here
BOT_USERNAME=your_bot_username

# Database (SQLite by default)
DATABASE_URL="file:./dev.db"

# Optional: Enable LLM-powered reflections
ENABLE_LLM=false
OPENAI_API_KEY=your_openai_key_here

# Optional: Custom cron schedule (default: 9 PM daily)
NIGHTLY_CRON="0 21 * * *"
```

## Commands

| Command | Description |
|---------|-------------|
| `/start` | Start the bot / view status |
| `/win <text>` | Log a small win |
| `/goal <text>` | Set a goal for today |
| `/mood <1-5> [text]` | Log your mood with optional context |
| `/status` | Check your relationship status |
| `/invite` | Generate an invite link for your partner |
| `/help` | Show available commands |

## How It Works

1. **Start the bot** and get an invite link
2. **Share the link** with your partner
3. **Check in daily** with wins, goals, and moods
4. **Receive reflections** every night about your partner's day

## Project Structure

```
src/
├── bot/           # Telegram handlers
│   └── commands/  # Command implementations
├── domain/        # Business logic
├── services/      # AI, cron, external services
├── db/            # Prisma client
└── index.ts       # Entry point
```

## Development

```bash
# Run with hot reload
npm run dev

# Generate Prisma client after schema changes
npm run db:generate

# Apply schema changes to database
npm run db:push

# Open database GUI
npm run db:studio

# Build for production
npm run build
npm start
```

## Reflection Engine

The bot uses a template-based reflection system that:
- Analyzes daily entries (wins, goals, moods)
- Selects appropriate templates based on patterns
- Generates warm, supportive messages for partners

Set `ENABLE_LLM=true` and provide an `OPENAI_API_KEY` to enable AI-powered reflections for more nuanced responses.

## License

MIT

