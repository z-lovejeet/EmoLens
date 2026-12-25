'use client';

import { useId } from 'react';
import styles from './Strength.module.css';

export const STRENGTHS = ['Barely there', 'Mild', 'Clear', 'Strong', 'Very strong'];

interface Props {
  /** What is being rated, for screen readers. */
  label: string;
  value: number;
  onChange: (value: number) => void;
}

/** One ring for barely there, five for very strong: the same count the body shows. Show STRENGTHS[value - 1] beside it. */
export function Strength({ label, value, onChange }: Props) {
  const name = useId();
  return (
    <fieldset className={styles.strength}>
      <legend className="sr-only">How strong: {label}</legend>
      <div className={styles.steps}>
        {STRENGTHS.map((word, i) => {
          const n = i + 1;
          return (
            <label key={word} className={styles.step} title={word}>
              <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} />
              <svg viewBox="-24 -24 48 48" aria-hidden="true">
                <circle className={styles.disc} r="23" />
                <circle className={styles.dot} r="1.9" />
                {Array.from({ length: n }, (_, k) => (
                  <circle key={k} className={styles.ring} r={4.6 + k * 3.7} />
                ))}
              </svg>
              <span className="sr-only">{word}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
