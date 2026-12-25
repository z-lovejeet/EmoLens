/**
 * How every sensation looks.
 *
 * Each word has two halves that say the same thing: a ring pattern that lives
 * on the body, and a way of setting the letters. The body (WebGL), the ring
 * artwork (canvas) and the type (CSS) all read from this one table.
 */

export type Hue = 'heat' | 'cold' | 'press' | 'spark' | 'pain' | 'churn' | 'faint';

/** Drawn only on ultramarine, so all of these are light enough to read there. */
export const HUES: Record<Hue, string> = {
  heat: '#ff8142',
  cold: '#a4ecff',
  press: '#ffa3d1',
  spark: '#ffe35e',
  pain: '#ff7b74',
  churn: '#aeea8f',
  faint: '#dde6cf',
};

export interface RingLook {
  hue: Hue;
  /** Share of each ring that is line rather than gap, 0 to 1. */
  weight: number;
  /** 0 is crisp, 1 is fog. */
  soft?: number;
  /** Wash of colour under the rings. */
  fill?: number;
  /** How far lines wander, how fine the wander is, how fast it moves. */
  wobble?: [amount: number, detail: number, speed: number];
  /** Rings per second. Positive travels outward. */
  flow?: number;
  /** Pulses per second and how far each one pushes. */
  beat?: [rate: number, amount: number];
  /** Splits rings into this many dashes, with this share filled, turning. */
  dash?: [count: number, share: number, turn: number];
  /** Rings join into a spiral with this many arms. */
  swirl?: number;
  /** Positive droops downward, negative lifts. */
  sag?: number;
  /** Positive is wide and low, negative is tall and narrow. */
  squash?: number;
  shake?: number;
  /** Millimetres the skin itself moves. Negative presses in. */
  push?: number;
}

export interface LetterLook {
  /** 100 to 900. */
  wght: number;
  /** 50 is half as wide as normal, 150 half as wide again. */
  wdth?: number;
  /** Degrees. Negative leans forward. */
  slnt?: number;
  /** Letter spacing in em. */
  space?: number;
  /** Name of a movement in globals.css. */
  move?: 'buzz' | 'beat' | 'drift' | 'lean' | 'sink' | 'lift' | 'squeeze' | 'melt';
}

export interface Look {
  ring: RingLook;
  letters: LetterLook;
}

const LOOKS: Record<string, Look> = {
  /* Anywhere on the body */
  Tight: { ring: { hue: 'press', weight: 0.46, flow: -0.22, push: -3 }, letters: { wght: 700, wdth: 50, space: 0, move: 'squeeze' } },
  Heavy: { ring: { hue: 'faint', weight: 0.66, sag: 0.34, fill: 0.16, push: -2 }, letters: { wght: 900, wdth: 118, move: 'sink' } },
  Buzzing: { ring: { hue: 'spark', weight: 0.34, wobble: [0.42, 74, 7], shake: 0.05 }, letters: { wght: 560, wdth: 104, space: 0.02, move: 'buzz' } },
  Hot: { ring: { hue: 'heat', weight: 0.5, soft: 0.34, fill: 0.34, wobble: [0.3, 26, 0.7] }, letters: { wght: 820, wdth: 112, move: 'melt' } },
  Cold: { ring: { hue: 'cold', weight: 0.2, wobble: [0.12, 90, 0.05] }, letters: { wght: 200, wdth: 140, space: 0.03 } },
  Tingling: { ring: { hue: 'spark', weight: 0.3, dash: [26, 0.3, 0.5] }, letters: { wght: 330, wdth: 104, space: 0.1, move: 'buzz' } },
  Pressure: { ring: { hue: 'press', weight: 0.6, flow: -0.12, push: -6 }, letters: { wght: 900, wdth: 66, space: -0.01, move: 'squeeze' } },
  Numb: { ring: { hue: 'faint', weight: 0.2, dash: [14, 0.42, 0] }, letters: { wght: 150, wdth: 92 } },
  Aching: { ring: { hue: 'pain', weight: 0.44, soft: 0.22, beat: [0.28, 0.1] }, letters: { wght: 460, wdth: 134, slnt: -4, move: 'drift' } },
  Throbbing: { ring: { hue: 'pain', weight: 0.5, beat: [0.95, 0.2], push: 4 }, letters: { wght: 700, wdth: 100, move: 'beat' } },

  /* Head */
  Foggy: { ring: { hue: 'faint', weight: 0.62, soft: 0.95, wobble: [0.7, 16, 0.25] }, letters: { wght: 280, wdth: 124, space: 0.04, move: 'drift' } },
  Spinning: { ring: { hue: 'churn', weight: 0.42, swirl: 1, dash: [0, 1, 1.5] }, letters: { wght: 520, wdth: 120, slnt: -10, move: 'lean' } },
  Pounding: { ring: { hue: 'pain', weight: 0.62, beat: [1.35, 0.26], push: 5 }, letters: { wght: 900, wdth: 88, move: 'beat' } },
  Fuzzy: { ring: { hue: 'faint', weight: 0.5, soft: 0.5, wobble: [0.4, 190, 3.2] }, letters: { wght: 400, wdth: 108, space: 0.03, move: 'buzz' } },
  Sharp: { ring: { hue: 'pain', weight: 0.2, dash: [7, 0.62, 0], squash: -0.4 }, letters: { wght: 520, wdth: 58, slnt: -10 } },

  /* Throat */
  Lump: { ring: { hue: 'press', weight: 0.72, fill: 0.3, push: 6 }, letters: { wght: 900, wdth: 96 } },
  Choking: { ring: { hue: 'press', weight: 0.5, flow: -0.42, squash: 0.5, push: -4 }, letters: { wght: 640, wdth: 50, space: 0.005, move: 'squeeze' } },
  Dry: { ring: { hue: 'heat', weight: 0.2, wobble: [0.55, 70, 0.02], dash: [11, 0.7, 0] }, letters: { wght: 300, wdth: 78, space: 0.05 } },
  Swollen: { ring: { hue: 'pain', weight: 0.66, fill: 0.22, beat: [0.35, 0.14], push: 6 }, letters: { wght: 860, wdth: 150, move: 'beat' } },

  /* Chest */
  Racing: { ring: { hue: 'spark', weight: 0.4, flow: 1.25, beat: [1.7, 0.07], push: 2 }, letters: { wght: 640, wdth: 130, slnt: -10, move: 'lean' } },
  Fluttery: { ring: { hue: 'spark', weight: 0.26, wobble: [0.62, 34, 3.4] }, letters: { wght: 380, wdth: 100, slnt: -6, move: 'lift' } },
  Hollow: { ring: { hue: 'faint', weight: 0.14, flow: -0.06, push: -5 }, letters: { wght: 150, wdth: 150 } },
  Burning: { ring: { hue: 'heat', weight: 0.52, fill: 0.42, wobble: [0.85, 38, 1.7], sag: -0.24 }, letters: { wght: 780, wdth: 90, move: 'melt' } },
  Constricted: { ring: { hue: 'press', weight: 0.44, flow: -0.3, squash: 0.62, push: -5 }, letters: { wght: 620, wdth: 50, space: -0.02, move: 'squeeze' } },

  /* Stomach */
  Churning: { ring: { hue: 'churn', weight: 0.5, swirl: 1, wobble: [0.45, 18, 0.7], dash: [0, 1, -0.7] }, letters: { wght: 660, wdth: 112, slnt: -5, move: 'lean' } },
  Knotted: { ring: { hue: 'press', weight: 0.42, swirl: 3, wobble: [0.3, 40, 0.1] }, letters: { wght: 760, wdth: 62, space: -0.05 } },
  Sinking: { ring: { hue: 'churn', weight: 0.4, sag: 0.5, flow: 0.16, push: -4 }, letters: { wght: 440, wdth: 110, move: 'sink' } },
  Nauseous: { ring: { hue: 'churn', weight: 0.46, soft: 0.2, wobble: [0.95, 15, 0.8] }, letters: { wght: 480, wdth: 118, move: 'drift' } },
  Butterflies: { ring: { hue: 'spark', weight: 0.24, wobble: [0.75, 46, 2.8], sag: -0.12 }, letters: { wght: 340, wdth: 106, slnt: -8, move: 'lift' } },

  /* Shoulders */
  Locked: { ring: { hue: 'press', weight: 0.76 }, letters: { wght: 880, wdth: 74 } },
  Raised: { ring: { hue: 'press', weight: 0.38, sag: -0.36, flow: 0.1 }, letters: { wght: 520, wdth: 84, move: 'lift' } },
  Hunched: { ring: { hue: 'press', weight: 0.5, sag: 0.28, squash: 0.35 }, letters: { wght: 720, wdth: 92, slnt: -6, move: 'sink' } },
  Stiff: { ring: { hue: 'press', weight: 0.56, dash: [4, 0.86, 0] }, letters: { wght: 780, wdth: 60 } },

  /* Hands */
  Shaky: { ring: { hue: 'spark', weight: 0.36, shake: 0.13, wobble: [0.2, 80, 6] }, letters: { wght: 480, wdth: 100, space: 0.03, move: 'buzz' } },
  Clenched: { ring: { hue: 'press', weight: 0.6, flow: -0.34, push: -3 }, letters: { wght: 900, wdth: 50, space: -0.04, move: 'squeeze' } },
  Sweaty: { ring: { hue: 'cold', weight: 0.4, sag: 0.24, dash: [9, 0.46, 0], soft: 0.12 }, letters: { wght: 560, wdth: 104, move: 'sink' } },
  Restless: { ring: { hue: 'spark', weight: 0.34, flow: 0.62, wobble: [0.28, 40, 1.6] }, letters: { wght: 540, wdth: 116, slnt: -7, move: 'lean' } },

  /* Back */
  Rigid: { ring: { hue: 'press', weight: 0.6, squash: -0.5 }, letters: { wght: 820, wdth: 56 } },
  Curling: { ring: { hue: 'churn', weight: 0.42, swirl: 1, sag: 0.2, dash: [0, 1, 0.35] }, letters: { wght: 500, wdth: 100, slnt: -9, move: 'lean' } },
  Tense: { ring: { hue: 'press', weight: 0.36, flow: -0.14, push: -2 }, letters: { wght: 660, wdth: 50, space: 0.01, move: 'squeeze' } },

  /* Legs */
  Weak: { ring: { hue: 'faint', weight: 0.16, sag: 0.22, dash: [20, 0.6, 0], wobble: [0.3, 24, 0.4] }, letters: { wght: 200, wdth: 92, move: 'sink' } },
  Jelly: { ring: { hue: 'churn', weight: 0.5, wobble: [0.9, 20, 1.9], push: 3 }, letters: { wght: 720, wdth: 120, move: 'drift' } },
  Bouncing: { ring: { hue: 'spark', weight: 0.46, beat: [1.5, 0.22], sag: -0.12 }, letters: { wght: 700, wdth: 104, move: 'lift' } },

  /* Feet */
  Rooted: { ring: { hue: 'churn', weight: 0.7, sag: 0.3, fill: 0.16 }, letters: { wght: 900, wdth: 104 } },
  Floating: { ring: { hue: 'cold', weight: 0.2, flow: 0.18, soft: 0.16, sag: -0.18 }, letters: { wght: 260, wdth: 128, move: 'lift' } },
  Tapping: { ring: { hue: 'spark', weight: 0.52, beat: [1.1, 0.16], dash: [3, 0.8, 0] }, letters: { wght: 680, wdth: 84, move: 'beat' } },
};

/** Words people type themselves get a plain, honest pattern. */
const OWN_WORD: Look = {
  ring: { hue: 'faint', weight: 0.4, wobble: [0.3, 28, 0.4] },
  letters: { wght: 520, wdth: 100 },
};

const byKey = new Map(Object.entries(LOOKS).map(([word, look]) => [word.toLowerCase(), look]));

export function lookOf(type: string): Look {
  return byKey.get(type.trim().toLowerCase()) ?? OWN_WORD;
}

/** Hover: two quiet rings that open under the pointer. */
export const TOUCH_RING: RingLook = { hue: 'faint', weight: 0.3, flow: 0.42 };

/** Inline style that sets a word the way it feels. */
export function lettersOf(type: string): React.CSSProperties {
  const { wght, wdth = 100, slnt = 0, space = 0 } = lookOf(type).letters;
  return {
    '--w': wght,
    '--wd': `${wdth}%`,
    '--sl': `${slnt}deg`,
    '--ls': `${space}em`,
  } as React.CSSProperties;
}
