import { askAI } from '../llm';
import { emotionOutputSchema, filterUnsafeContent } from '../validation';
import { getStaticFallbackSuggestions } from '../fallback';
import { SYSTEM_PROMPT } from '@/lib/prompts/system';
import { buildInitialMappingPrompt } from '@/lib/prompts/emotionMapping';
import { buildRemappingPrompt } from '@/lib/prompts/remapping';
import type { DictionaryEntry } from '../state';

/**
 * Node 2: mapEmotion
 * Maps body sensations to 2-4 emotion suggestions.
 * If no AI model gives a usable answer, people get the standard list and are told so.
 */
export async function mapEmotionNode(state: {
  parsedInput: string | null;
  userDictionary: DictionaryEntry[];
  mappingAttempt: number;
  previousSuggestions: string[];
  rejectionContext: string | null;
}) {
  const {
    parsedInput,
    userDictionary,
    mappingAttempt,
    previousSuggestions,
    rejectionContext,
  } = state;

  if (!parsedInput) {
    return { error: 'No parsed input available' };
  }

  const prompt =
    mappingAttempt === 0
      ? buildInitialMappingPrompt(parsedInput, userDictionary)
      : buildRemappingPrompt(parsedInput, userDictionary, previousSuggestions, rejectionContext);

  const answer = await askAI(emotionOutputSchema, SYSTEM_PROMPT, prompt);

  if (!answer) {
    return {
      emotionSuggestions: getStaticFallbackSuggestions(parsedInput),
      validationMessage:
        'Your body is sending clear signals. Here are some possibilities based on what you described.',
      mappingAttempt: mappingAttempt + 1,
      usedFallback: true,
    };
  }

  return {
    emotionSuggestions: answer.suggestions,
    validationMessage: filterUnsafeContent(answer.validation),
    mappingAttempt: mappingAttempt + 1,
    previousSuggestions: answer.suggestions.map((s) => s.emotion),
    usedFallback: false,
  };
}
