import type { Entry, User } from "../db/client.js";
import { groupEntriesByType, getLatestMoodScore } from "../domain/entry.js";
import { generateReflection } from "./ai.js";

/**
 * Template-based reflection engine
 * Uses simple heuristics for 80% of cases, LLM for complex situations
 */

interface PartnerDay {
  partner: User;
  entries: Entry[];
}

/**
 * Generate a reflection about a partner's day for the other person
 */
export async function generatePartnerReflection(day: PartnerDay): Promise<string> {
  const { partner, entries } = day;
  const { wins, goals, moods } = groupEntriesByType(entries);
  const partnerName = partner.displayName ?? "your partner";

  const latestMood = getLatestMoodScore(moods);
  const hasWins = wins.length > 0;
  const hasGoals = goals.length > 0;

  // If no entries at all, return a gentle message
  if (entries.length === 0) {
    return `${partnerName} didn't log anything today. Sometimes quiet days happen — maybe reach out and see how they're doing? 💙`;
  }

  // Template selection based on patterns
  const template = selectTemplate({
    partnerName,
    latestMood,
    hasWins,
    hasGoals,
    wins,
    goals,
    moods,
  });

  // For v1, use templates. Can enhance with LLM later for complex cases.
  // The generateReflection function will use the template as fallback if LLM is disabled
  const moodContext =
    moods.length > 0 && moods[moods.length - 1]?.text
      ? moods[moods.length - 1]!.text
      : null;

  return generateReflection(
    {
      partnerName,
      wins: wins.map((w) => w.text),
      goals: goals.map((g) => g.text),
      latestMoodScore: latestMood,
      moodContext,
    },
    template
  );
}

interface TemplateParams {
  partnerName: string;
  latestMood: number | null;
  hasWins: boolean;
  hasGoals: boolean;
  wins: Entry[];
  goals: Entry[];
  moods: Entry[];
}

/**
 * Select the best template based on the day's pattern
 */
function selectTemplate(params: TemplateParams): string {
  const { partnerName, latestMood, hasWins, hasGoals, wins, goals, moods } = params;

  // Low mood patterns (mood ≤ 2)
  if (latestMood !== null && latestMood <= 2) {
    if (hasWins) {
      const win = wins[wins.length - 1]!.text;
      return `${partnerName} was having a tough day (mood: ${latestMood}/5) but still managed a small win: "${win}". That took more effort than they give themselves credit for. 💙`;
    }
    const moodText = moods[moods.length - 1]?.text;
    if (moodText) {
      return `${partnerName} is going through a hard time: "${moodText}". It might be a good moment to send some love their way. 💙`;
    }
    return `${partnerName} logged a low mood today (${latestMood}/5). Sometimes just knowing you're thinking of them can help. 💙`;
  }

  // High mood patterns (mood ≥ 4)
  if (latestMood !== null && latestMood >= 4) {
    if (hasWins) {
      const win = wins[wins.length - 1]!.text;
      return `${partnerName} is feeling good today (${latestMood}/5)! They celebrated a win: "${win}". Maybe celebrate together? 🎉`;
    }
    return `${partnerName} is in good spirits today (${latestMood}/5). What a nice day to connect! ✨`;
  }

  // Goals without wins
  if (hasGoals && !hasWins) {
    const goal = goals[goals.length - 1]!.text;
    return `${partnerName} set a goal today: "${goal}". They didn't log a win yet, but setting intentions counts. Cheer them on! 🌟`;
  }

  // Wins without mood
  if (hasWins && !latestMood) {
    const winTexts = wins.slice(-2).map((w) => w.text);
    if (winTexts.length > 1) {
      return `${partnerName} had some wins today: "${winTexts.join('" and "')}". Nice to see them making progress! 💪`;
    }
    return `${partnerName} logged a win: "${winTexts[0]}". Small steps matter! 💪`;
  }

  // Neutral mood with activity
  if (latestMood !== null && latestMood === 3) {
    if (hasWins) {
      const win = wins[wins.length - 1]!.text;
      return `${partnerName} had an okay day (${latestMood}/5) and accomplished: "${win}". Steady progress! 🌿`;
    }
    return `${partnerName} is having a so-so day (${latestMood}/5). A little message from you might brighten it up. 💙`;
  }

  // Default: some activity logged
  if (hasWins) {
    const win = wins[wins.length - 1]!.text;
    return `${partnerName} shared a win today: "${win}". Nice to see what they're up to! 💙`;
  }

  if (hasGoals) {
    const goal = goals[goals.length - 1]!.text;
    return `${partnerName} is thinking about: "${goal}". Rooting for them! 🌟`;
  }

  // Fallback
  return `${partnerName} checked in today. Stay connected! 💙`;
}

/**
 * Format a summary of entries for debugging/testing
 */
export function formatEntrySummary(entries: Entry[]): string {
  const { wins, goals, moods } = groupEntriesByType(entries);

  const parts: string[] = [];

  if (wins.length > 0) {
    parts.push(`${wins.length} win${wins.length > 1 ? "s" : ""}`);
  }
  if (goals.length > 0) {
    parts.push(`${goals.length} goal${goals.length > 1 ? "s" : ""}`);
  }
  if (moods.length > 0) {
    const latest = getLatestMoodScore(moods);
    parts.push(`mood: ${latest ?? "?"}/5`);
  }

  return parts.length > 0 ? parts.join(", ") : "no entries";
}

