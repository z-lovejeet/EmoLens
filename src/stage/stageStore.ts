import { create } from 'zustand';
import type { FigureId, Touch } from './figure';
import type { ZoneId } from '@/lib/store/checkinStore';

/** Space the figure must keep clear of. Values up to 1 are shares of the screen, above that pixels. */
export interface Inset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** How a page wants the figure framed. The stage eases between poses. */
export interface Pose {
  show: boolean;
  /** Point on the body to centre, in metres, before turning. */
  look: [x: number, y: number, z: number];
  /** Metres that must fit in the clear area. */
  span: { height: number; width: number };
  /** Radians. 0 faces you, PI shows the back. */
  turn: number;
  tilt: number;
  inset: Inset;
  /** Can people turn it by dragging, and tap it? */
  drag: boolean;
  touch: boolean;
  floor: number;
  /** Seconds to settle. */
  pace: number;
}

export interface Mark {
  zone: ZoneId;
  at: number[];
  n: number[];
  reach: number;
  layers: { type: string; intensity: number }[];
}

export type StageStatus = 'loading' | 'ready' | 'failed';

export const HIDDEN: Pose = {
  show: false,
  look: [0, 0.86, 0],
  span: { height: 1.95, width: 0.8 },
  turn: 0,
  tilt: 0,
  inset: { top: 0, right: 0, bottom: 0, left: 0 },
  drag: false,
  touch: false,
  floor: 1,
  pace: 0.7,
};

interface StageState {
  status: StageStatus;
  figure: FigureId;
  pose: Pose;
  marks: Mark[];
  /** A band of contour lines travels through the body while the AI reads the map. */
  reading: boolean;
  /** What the pointer is over, reported by the stage. */
  hover: Touch | null;
  /** A place a list or label wants to point out on the body. */
  pointed: Touch | null;
  onTouch: ((touch: Touch) => void) | null;

  setStatus: (status: StageStatus) => void;
  setFigure: (figure: FigureId) => void;
  setPose: (pose: Partial<Pose>) => void;
  setMarks: (marks: Mark[]) => void;
  setReading: (reading: boolean) => void;
  setHover: (hover: Touch | null) => void;
  setPointed: (pointed: Touch | null) => void;
  setOnTouch: (handler: ((touch: Touch) => void) | null) => void;
}

export const useStage = create<StageState>((set) => ({
  status: 'loading',
  figure: 'one',
  pose: HIDDEN,
  marks: [],
  reading: false,
  hover: null,
  pointed: null,
  onTouch: null,

  setStatus: (status) => set({ status }),
  setFigure: (figure) => {
    try {
      localStorage.setItem('emolens-figure', figure);
    } catch {
      // Private browsing: the choice just lasts for this visit.
    }
    set({ figure });
  },
  setPose: (pose) => set({ pose: { ...HIDDEN, ...pose } }),
  setMarks: (marks) => set({ marks }),
  setReading: (reading) => set({ reading }),
  setHover: (hover) => set({ hover }),
  setPointed: (pointed) => set({ pointed }),
  setOnTouch: (onTouch) => set({ onTouch }),
}));
