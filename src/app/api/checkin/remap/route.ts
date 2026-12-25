import { NextResponse } from 'next/server';
import { CRISIS_MESSAGE, mentionsCrisis } from '@/lib/ai/crisis';
import { emotionGraph } from '@/lib/ai/graph';
import { checkRateLimit, getClientIdentifier } from '@/lib/ai/rateLimit';

interface RemapRequest {
  threadId: string;
  rejectionReason?: string;
}

export async function POST(request: Request) {
  try {
    const body: RemapRequest = await request.json();

    // Validate required fields
    if (!body.threadId) {
      return NextResponse.json(
        { error: 'threadId is required.' },
        { status: 400 }
      );
    }

    // The reason is the person's own words, so check them before any AI does, and
    // before the rate limit. Same reply as a crisis on the first check-in.
    if (mentionsCrisis(body.rejectionReason)) {
      return NextResponse.json({
        crisis: true,
        validationMessage: CRISIS_MESSAGE,
        threadId: body.threadId,
      });
    }

    // Rate limiting
    const clientId = getClientIdentifier(request);
    if (!checkRateLimit(clientId, 'remap')) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a moment before trying again.' },
        { status: 429 }
      );
    }

    // Re-invoke the graph with rejection context
    // The mapEmotion node will check mappingAttempt > 0 and use remapping prompt
    const result = await emotionGraph.invoke(
      {
        rejectionContext: body.rejectionReason ?? null,
      },
      {
        configurable: { thread_id: body.threadId },
      }
    );

    // Error state
    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      suggestions: result.emotionSuggestions,
      validation: result.validationMessage,
      threadId: body.threadId,
      usedFallback: result.usedFallback,
    });
  } catch (error) {
    console.error('[/api/checkin/remap] Error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
