import { askAI } from '../llm';
import { copingOutputSchema } from '../validation';
import { getStaticCopingStrategies } from '../fallback';
import { COPING_SYSTEM_PROMPT, buildCopingPrompt } from '@/lib/prompts/copingSuggestion';
import type { BodyZoneInput, DictionaryEntry } from '../state';

/**
 * Extracts coping history from the dictionary for a specific emotion.
 */
function getDictionaryContext(
  dictionary: DictionaryEntry[],
  emotion: string
): { effectiveCoping: string[]; ineffectiveCoping: string[] } | null {
  const entry = dictionary.find((e) => e.emotion === emotion);
  if (!entry) return null;
  return {
    effectiveCoping: entry.effectiveCoping,
    ineffectiveCoping: entry.ineffectiveCoping,
  };
}

/**
 * Node 4: suggestCoping
 * Generates 3-5 personalized coping strategies, or standard ones if no AI model answers.
 */
export async function suggestCopingNode(state: {
  selectedEmotion: string | null;
  bodyData: BodyZoneInput[];
  sensoryPreferences: string[];
  userDictionary: DictionaryEntry[];
}) {
  const { selectedEmotion, bodyData, sensoryPreferences, userDictionary } = state;

  if (!selectedEmotion) {
    return { copingStrategies: getStaticCopingStrategies('general') };
  }

  const dictionaryContext = getDictionaryContext(userDictionary, selectedEmotion);
  const prompt = buildCopingPrompt(selectedEmotion, bodyData, sensoryPreferences, dictionaryContext);
  const answer = await askAI(copingOutputSchema, COPING_SYSTEM_PROMPT, prompt);

  return { copingStrategies: answer?.strategies ?? getStaticCopingStrategies(selectedEmotion) };
}
