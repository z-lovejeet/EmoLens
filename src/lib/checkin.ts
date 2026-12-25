import { getDictionaryLocal } from '@/lib/db/local/operations';
import { useCheckinStore } from '@/lib/store/checkinStore';

/** Something went wrong, said in words a person can act on. */
export class CheckinError extends Error {}

async function post<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new CheckinError('You seem to be offline. Your map is still here, so try again when you’re connected.');
  }
  if (response.status === 429) throw new CheckinError('That was a lot of tries in a row. Wait a minute, then try again.');
  if (!response.ok) throw unusable();
  return response.json();
}

const unusable = () => new CheckinError('That didn’t work on our side. Your map is still here, so you can try again.');

/** Any step can answer with this instead: what the person wrote sounds like danger. */
type OrCrisis<T> = T & { crisis?: boolean };

const bodyData = () => useCheckinStore.getState().marks.map(({ zone, sensations }) => ({ zone, sensations }));

/** Sends the map and stores what comes back. Resolves once /results has something to show. */
export async function readMap(signal?: AbortSignal) {
  const { note, setCheckinResult, setCrisis } = useCheckinStore.getState();
  const words = await getDictionaryLocal().catch(() => []);
  const data = await post<OrCrisis<Parameters<typeof setCheckinResult>[0]>>(
    '/api/checkin',
    {
      bodyData: bodyData(),
      context: note.trim() || undefined,
      dictionary: words.map((w) => ({
        emotion: w.emotion,
        bodyPatterns: w.body_patterns,
        frequency: w.frequency,
        effectiveCoping: w.effective_coping,
        ineffectiveCoping: w.ineffective_coping,
      })),
    },
    signal,
  );
  if (data.crisis) return setCrisis();
  if (!data.suggestions?.length) throw unusable();
  setCheckinResult(data);
}

/** None of the words fitted: ask for different ones. */
export async function tryOtherWords(signal?: AbortSignal) {
  const { threadId, setRemapResult, setCrisis } = useCheckinStore.getState();
  const data = await post<OrCrisis<Parameters<typeof setRemapResult>[0]>>('/api/checkin/remap', { threadId }, signal);
  if (data.crisis) return setCrisis();
  if (!data.suggestions?.length) throw unusable();
  setRemapResult(data);
}

/** A word fitted: get things that might help, and a card. */
export async function chooseWord(emotion: string, signal?: AbortSignal) {
  const { threadId, setSelectionResult, setCrisis } = useCheckinStore.getState();
  const data = await post<OrCrisis<Omit<Parameters<typeof setSelectionResult>[0], 'emotion'>>>(
    '/api/checkin/select',
    { threadId, selectedEmotion: emotion, bodyData: bodyData() },
    signal,
  );
  // Their own word can be a cry for help too.
  if (data.crisis) return setCrisis();
  if (!data.copingStrategies?.length) throw unusable();
  setSelectionResult({ ...data, emotion });
}

/** Turns "Step 1: ... Step 2: ..." or numbered lines into a list. */
export function stepsOf(instructions: string): string[] {
  // A number can also end a sentence ("for a count of 4."), so split only where a step really starts.
  const start = /\bstep\s*\d/i.test(instructions) ? /\bstep\s*\d+\s*[:.)-]?\s*/i : /(?:^|(?<=[.!?])\s+|\n\s*)\d+\s*[:.)-]\s+/;
  const tidy = (parts: string[]) => parts.map((part) => part.trim()).filter(Boolean);
  const steps = tidy(instructions.split(start));
  return steps.length > 1 ? steps : tidy(instructions.split(/\n+/));
}
