import { askAI } from '../llm';
import { cardOutputSchema } from '../validation';
import { buildStaticCard } from '../fallback';
import { CARD_SYSTEM_PROMPT, buildCardPrompt } from '@/lib/prompts/cardGeneration';
import type { BodyZoneInput, CopingStrategy } from '../state';

/**
 * Node 5: generateCard
 * Generates a communication card for sharing with teachers/parents, or a standard one if no AI model answers.
 */
export async function generateCardNode(state: {
  selectedEmotion: string | null;
  bodyData: BodyZoneInput[];
  copingStrategies: CopingStrategy[];
  sensoryPreferences: string[];
}) {
  const { selectedEmotion, bodyData, copingStrategies, sensoryPreferences } = state;

  if (!selectedEmotion) {
    return { communicationCard: buildStaticCard('unknown', sensoryPreferences) };
  }

  const prompt = buildCardPrompt(selectedEmotion, bodyData, copingStrategies, sensoryPreferences);
  const card = await askAI(cardOutputSchema, CARD_SYSTEM_PROMPT, prompt);

  if (!card) {
    return { communicationCard: buildStaticCard(selectedEmotion, sensoryPreferences) };
  }

  return {
    communicationCard: { ...card, id: crypto.randomUUID(), generatedAt: new Date().toISOString() },
  };
}
