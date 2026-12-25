// TypeScript types for what EmoLens saves in the browser

export interface BodyZoneData {
  zone: string;
  sensations: {
    type: string;
    intensity: number;
  }[];
}

export interface EmotionSuggestion {
  emotion: string;
  confidence: number;
  category?: string;
  explanation: string;
  possibleCauses?: string[];
  bodyConnection: string;
}

export interface BodyPattern {
  zone: string;
  sensations: string[];
  avgIntensity: number;
}

export type CopingCategory =
  | 'breathing'
  | 'movement'
  | 'sensory'
  | 'grounding'
  | 'cognitive';
