import { ChatGroq } from '@langchain/groq';
import { z } from 'zod';
import { parseLLMJson } from './validation';

/**
 * Asked in this order. Each has its own daily limit at Groq.
 * Not Gemini: Google's terms rule out apps for people under 18, and its free plan may use what they send.
 */
const MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];

/** They normally answer in 1 to 2 seconds. */
const PATIENCE_MS = 5000;

/** Returns the first answer the app can use, or null if no model gives one. */
export async function askAI<T>(schema: z.ZodType<T>, system: string, prompt: string): Promise<T | null> {
  for (const model of MODELS) {
    try {
      const llm = new ChatGroq({
        model,
        apiKey: process.env.GROQ_API_KEY,
        temperature: 0.7,
        reasoningEffort: 'low',
        maxTokens: 2048, // The model's thinking counts towards this too
        maxRetries: 0, // The next model is a better retry
      });
      const reply = await llm.invoke([['system', system], ['human', prompt]], {
        signal: AbortSignal.timeout(PATIENCE_MS),
      });
      const answer = schema.safeParse(parseLLMJson(reply.text));
      if (answer.success) return answer.data;
      // Says which fields were wrong, never what they held: that is a young person's private life
      console.error(`[ai] ${model} gave an unusable answer (${reply.response_metadata.finish_reason}):`, z.prettifyError(answer.error));
    } catch (error) {
      console.error(`[ai] ${model} didn't answer:`, error instanceof Error ? error.message : error);
    }
  }
  return null;
}
