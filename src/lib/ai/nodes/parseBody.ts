import { CRISIS_MESSAGE, mentionsCrisis } from '../crisis';
import type { BodyZoneInput } from '../state';

/**
 * Deterministic crisis detection — no LLM needed.
 * Checks everything the person typed for crisis phrases, and body data for extreme distress patterns.
 */
function detectCrisis(
  bodyData: BodyZoneInput[],
  context: string | null
): boolean {
  // A sensation can be the person's own word too, so check those with the note
  const sensationWords = bodyData.flatMap((zone) => zone.sensations.map((s) => s.type));
  if ([context, ...sensationWords].some((typed) => mentionsCrisis(typed))) {
    return true;
  }

  // High-intensity distress pattern:
  // 3+ zones at intensity >= 5 AND 2+ numb/frozen/hollow sensations
  const maxIntensityZones = bodyData.filter((zone) =>
    zone.sensations.some((s) => s.intensity >= 5)
  );
  const numbSensations = bodyData
    .flatMap((z) => z.sensations)
    .filter((s) => ['numb', 'frozen', 'hollow'].includes(s.type.toLowerCase()));

  if (maxIntensityZones.length >= 3 && numbSensations.length >= 2) {
    return true;
  }

  return false;
}

/**
 * Formats body data into a human-readable string for the AI prompt.
 */
function formatBodyDataForPrompt(bodyData: BodyZoneInput[]): string {
  return bodyData
    .map((zone) => {
      const sensationList = zone.sensations
        .map((s) => `${s.type} (intensity: ${s.intensity}/5)`)
        .join(', ');
      return `- ${zone.zone}: ${sensationList}`;
    })
    .join('\n');
}

/**
 * Node 1: parseBody
 * Validates input, detects crisis, and formats body data for the AI prompt.
 * Pure computation — no LLM calls.
 */
export async function parseBodyNode(
  state: { bodyData: BodyZoneInput[]; context: string | null }
) {
  const { bodyData, context } = state;

  if (!bodyData || bodyData.length === 0) {
    return { error: 'No body data provided' };
  }

  const crisisDetected = detectCrisis(bodyData, context);

  if (crisisDetected) {
    return {
      crisisDetected: true,
      validationMessage: CRISIS_MESSAGE,
    };
  }

  const parsedInput = formatBodyDataForPrompt(bodyData);

  return {
    parsedInput,
    crisisDetected: false,
  };
}
