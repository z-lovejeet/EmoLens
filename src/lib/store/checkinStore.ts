import { create } from 'zustand';
import type { CardData, CopingStrategy, DictionaryEntry, EmotionSuggestion } from '@/lib/ai/state';

export type ZoneId =
  | 'head' | 'throat' | 'chest' | 'stomach' | 'back' | 'hips'
  | 'shoulder_l' | 'shoulder_r'
  | 'upper_arm_l' | 'upper_arm_r'
  | 'elbow_l' | 'elbow_r'
  | 'forearm_l' | 'forearm_r'
  | 'hand_l' | 'hand_r'
  | 'thigh_l' | 'thigh_r'
  | 'hamstring_l' | 'hamstring_r'
  | 'knee_l' | 'knee_r'
  | 'calf_l' | 'calf_r'
  | 'foot_l' | 'foot_r';

export interface SensationEntry {
  type: string;
  /** 1 barely there, 5 very strong. Drawn as that many rings. */
  intensity: number;
}

/** Exactly where on the figure someone touched, so rings open under the finger. */
export interface Spot {
  at: number[];
  n: number[];
}

interface CheckinState {
  /** What has been marked, in the order it was marked. */
  marks: { zone: ZoneId; sensations: SensationEntry[] }[];
  spots: Partial<Record<ZoneId, Spot>>;
  open: ZoneId | null;
  note: string;

  threadId: string | null;
  suggestions: EmotionSuggestion[];
  validationMessage: string | null;
  /** True when the AI did not answer and these came from the built-in list. */
  usedFallback: boolean;
  remapCount: number;

  selectedEmotion: string | null;
  copingStrategies: CopingStrategy[];
  communicationCard: CardData | null;
  dictionaryUpdate: DictionaryEntry | null;
  /** Strategy name to whether it helped. */
  feedback: Record<string, boolean>;
  saved: boolean;

  isCrisis: boolean;

  openZone: (zone: ZoneId, spot?: Spot) => void;
  closeZone: () => void;
  toggleSensation: (zone: ZoneId, type: string) => void;
  setIntensity: (zone: ZoneId, type: string, intensity: number) => void;
  clearZone: (zone: ZoneId) => void;
  setNote: (note: string) => void;

  setCheckinResult: (r: { suggestions: EmotionSuggestion[]; validation: string; threadId: string; usedFallback?: boolean }) => void;
  setRemapResult: (r: { suggestions: EmotionSuggestion[]; validation: string; usedFallback?: boolean }) => void;
  setCrisis: () => void;
  /** It was a misunderstanding. Keeps the map and note, so nothing has to be done again. */
  leaveCrisis: () => void;
  setSelectionResult: (r: {
    emotion: string;
    copingStrategies: CopingStrategy[];
    communicationCard: CardData;
    dictionaryUpdate?: DictionaryEntry | null;
  }) => void;
  /** Back to the suggestions, to pick a different word. */
  clearChoice: () => void;
  setFeedback: (strategy: string, helped: boolean) => void;
  setSaved: () => void;
  reset: () => void;
}

const NO_CHOICE = {
  selectedEmotion: null,
  copingStrategies: [],
  communicationCard: null,
  dictionaryUpdate: null,
  feedback: {},
  saved: false,
};

const EMPTY = {
  marks: [],
  spots: {},
  open: null,
  note: '',
  threadId: null,
  suggestions: [],
  validationMessage: null,
  usedFallback: false,
  remapCount: 0,
  isCrisis: false,
  ...NO_CHOICE,
};

const DEFAULT_INTENSITY = 3;

export const useCheckinStore = create<CheckinState>((set) => ({
  ...EMPTY,

  openZone: (zone, spot) =>
    set((s) => ({ open: zone, spots: spot ? { ...s.spots, [zone]: spot } : s.spots })),
  closeZone: () => set({ open: null }),

  toggleSensation: (zone, type) =>
    set((s) => {
      const mark = s.marks.find((m) => m.zone === zone);
      if (!mark) return { marks: [...s.marks, { zone, sensations: [{ type, intensity: DEFAULT_INTENSITY }] }] };
      const has = mark.sensations.some((x) => x.type === type);
      const sensations = has
        ? mark.sensations.filter((x) => x.type !== type)
        : [...mark.sensations, { type, intensity: DEFAULT_INTENSITY }];
      return {
        marks: sensations.length
          ? s.marks.map((m) => (m.zone === zone ? { ...m, sensations } : m))
          : s.marks.filter((m) => m.zone !== zone),
      };
    }),
  setIntensity: (zone, type, intensity) =>
    set((s) => ({
      marks: s.marks.map((m) =>
        m.zone === zone
          ? { ...m, sensations: m.sensations.map((x) => (x.type === type ? { ...x, intensity } : x)) }
          : m,
      ),
    })),
  clearZone: (zone) => set((s) => ({ marks: s.marks.filter((m) => m.zone !== zone) })),
  setNote: (note) => set({ note }),

  // A new reading always starts clean, so last time's choice never shows through.
  setCheckinResult: ({ suggestions, validation, threadId, usedFallback = false }) =>
    set({
      ...NO_CHOICE,
      suggestions,
      validationMessage: validation,
      threadId,
      usedFallback,
      remapCount: 0,
      isCrisis: false,
    }),
  setRemapResult: ({ suggestions, validation, usedFallback = false }) =>
    set((s) => ({ suggestions, validationMessage: validation, usedFallback, remapCount: s.remapCount + 1 })),
  setCrisis: () => set({ ...NO_CHOICE, isCrisis: true, suggestions: [] }),
  leaveCrisis: () => set({ isCrisis: false }),
  setSelectionResult: ({ emotion, copingStrategies, communicationCard, dictionaryUpdate = null }) =>
    set({ ...NO_CHOICE, selectedEmotion: emotion, copingStrategies, communicationCard, dictionaryUpdate }),
  clearChoice: () => set(NO_CHOICE),
  setFeedback: (strategy, helped) => set((s) => ({ feedback: { ...s.feedback, [strategy]: helped } })),
  setSaved: () => set({ saved: true }),
  reset: () => set(EMPTY),
}));

/* ── Names ───────────────────────────────────────────────────────────────── */

const PARTS: Record<string, string> = {
  head: 'Head',
  throat: 'Throat',
  chest: 'Chest',
  stomach: 'Stomach',
  back: 'Back',
  hips: 'Hips',
  shoulder: 'Shoulder',
  upper_arm: 'Upper arm',
  elbow: 'Elbow',
  forearm: 'Forearm',
  hand: 'Hand',
  thigh: 'Thigh',
  hamstring: 'Back of thigh',
  knee: 'Knee',
  calf: 'Lower leg',
  foot: 'Foot',
};

/** Body areas in reading order. Paired ones have a left and a right. */
export const BODY_PARTS: { part: string; label: string; zones: ZoneId[] }[] = Object.entries(PARTS).map(
  ([part, label]) => ({
    part,
    label,
    zones: (['head', 'throat', 'chest', 'stomach', 'back', 'hips'].includes(part)
      ? [part]
      : [`${part}_l`, `${part}_r`]) as ZoneId[],
  }),
);

export function zoneLabel(zone: string): string {
  const side = zone.endsWith('_l') ? 'Left' : zone.endsWith('_r') ? 'Right' : '';
  const part = PARTS[zone.replace(/_[lr]$/, '')] ?? zone.replace(/_/g, ' ');
  if (!side) return part;
  return part.startsWith('Back of') ? `Back of ${side.toLowerCase()} thigh` : `${side} ${part.toLowerCase()}`;
}
