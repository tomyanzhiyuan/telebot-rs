import OpenAI from "openai";

// AI service wrapper
// All LLM calls go through this module for easy toggle/swap/cost monitoring

const ENABLE_LLM = process.env.ENABLE_LLM === "true";

let openai: OpenAI | null = null;

function getClient(): OpenAI {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is required when ENABLE_LLM=true");
    }
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

export interface ReflectionInput {
  partnerName: string;
  wins: string[];
  goals: string[];
  latestMoodScore: number | null;
  moodContext: string | null;
}

/**
 * Generate an emotionally supportive reflection about a partner's day
 * Falls back to template if LLM is disabled
 */
export async function generateReflection(
  input: ReflectionInput,
  fallbackTemplate: string
): Promise<string> {
  if (!ENABLE_LLM) {
    console.log("[AI] LLM disabled, using template fallback");
    return fallbackTemplate;
  }

  try {
    console.log("[AI] Generating reflection via OpenAI...");

    const client = getClient();
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a warm, emotionally intelligent assistant helping someone stay connected with their long-distance partner. 

Your job is to write a brief, supportive reflection (1-3 sentences) about how their partner's day went, based on the check-ins they logged.

Guidelines:
- Be warm, genuine, and non-judgmental
- Acknowledge effort, not just achievement
- Be gentle about low moods or missed goals
- Keep it brief and conversational
- Don't be cheesy or over-the-top
- Speak directly to the reader about their partner`,
        },
        {
          role: "user",
          content: `Write a reflection for someone about their partner "${input.partnerName}":

${input.wins.length > 0 ? `Wins logged today: ${input.wins.join("; ")}` : "No wins logged today"}
${input.goals.length > 0 ? `Goals set: ${input.goals.join("; ")}` : "No goals set today"}
${input.latestMoodScore !== null ? `Latest mood: ${input.latestMoodScore}/5${input.moodContext ? ` - "${input.moodContext}"` : ""}` : "No mood logged"}

Write a warm, brief reflection (1-3 sentences).`,
        },
      ],
      max_tokens: 150,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.log("[AI] Empty response, using fallback");
      return fallbackTemplate;
    }

    console.log("[AI] Generated reflection successfully");
    return content.trim();
  } catch (error) {
    console.error("[AI] Error generating reflection:", error);
    return fallbackTemplate;
  }
}

/**
 * Check if LLM is enabled
 */
export function isLlmEnabled(): boolean {
  return ENABLE_LLM;
}

