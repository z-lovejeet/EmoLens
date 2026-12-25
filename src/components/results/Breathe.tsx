'use client';

import { useEffect, useState } from 'react';
import styles from './Breathe.module.css';

/** Seconds for each part of a breath. */
export interface Rhythm {
  in: number;
  hold: number;
  out: number;
  rest: number;
}

const CALM: Rhythm = { in: 4, hold: 0, out: 6, rest: 0 };

/** Reads the counts out of written steps, so the guide never disagrees with them. */
export function rhythmOf(steps: string[]): Rhythm | null {
  const find = (pattern: RegExp) => steps.flatMap((s) => [...s.matchAll(pattern)].map((m) => Number(m[1])));
  const [inward] = find(/\b(?:breathe?\s+in|inhale)\b[^.;]*?(\d+)/gi);
  const [outward] = find(/\b(?:breathe?\s+out|exhale)\b[^.;]*?(\d+)/gi);
  const [hold = 0, rest = 0] = find(/\bhold\b[^.;]*?(\d+)/gi);
  const sane = (n: number) => n >= 2 && n <= 10;
  if (!sane(inward) || !sane(outward)) return null;
  return { in: inward, hold: sane(hold) ? hold : 0, out: outward, rest: sane(rest) ? rest : 0 };
}

const NAMES: Record<keyof Rhythm, string> = { in: 'Breathe in', hold: 'Hold', out: 'Breathe out', rest: 'Hold' };

/** The rings do the counting. */
export function Breathe({ rhythm = CALM }: { rhythm?: Rhythm }) {
  const parts = (['in', 'hold', 'out', 'rest'] as const).filter((p) => rhythm[p] > 0);
  const whole = parts.reduce((sum, p) => sum + rhythm[p], 0);
  const [second, setSecond] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSecond((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  let left = second % whole;
  let now = parts[0];
  for (const p of parts) {
    now = p;
    if (left < rhythm[p]) break;
    left -= rhythm[p];
  }
  const full = now === 'in' || now === 'hold';
  return (
    <div className={styles.breathe} data-full={full} style={{ '--for': `${rhythm[full ? 'in' : 'out']}s` } as React.CSSProperties}>
      <div className={styles.rings} aria-hidden="true">
        <i /><i /><i /><i />
      </div>
      <p>
        <strong>{NAMES[now]}</strong>
        <span aria-hidden="true">{rhythm[now] - left}</span>
      </p>
    </div>
  );
}
