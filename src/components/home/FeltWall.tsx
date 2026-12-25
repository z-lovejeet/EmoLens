'use client';

import { useState } from 'react';
import { Felt } from '@/components/ui/Felt';
import { Strength, STRENGTHS } from '@/components/ui/Strength';
import { useHere, useMarks } from './Chapter';
import styles from './FeltWall.module.css';

const WORDS = [
  'Tight', 'Heavy', 'Buzzing', 'Hollow', 'Racing', 'Foggy', 'Knotted', 'Burning', 'Numb', 'Swollen', 'Fluttery',
  'Choking', 'Cold', 'Pounding', 'Sinking', 'Tingling', 'Sharp', 'Churning', 'Pressure', 'Floating', 'Shaky',
  'Hot',
];

/** Pick any word and the figure wears it. */
export function FeltWall() {
  const here = useHere();
  const [type, setType] = useState('Buzzing');
  const [strength, setStrength] = useState(4);
  useMarks([{ zone: 'chest', layers: [{ type, intensity: strength }] }], here);

  return (
    <div>
      <ul className={styles.words}>
        {WORDS.map((word) => (
          <li key={word}>
            <button type="button" className={styles.word} aria-pressed={word === type} onClick={() => setType(word)}>
              <Felt type={word} live={word === type} />
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.strength}>
        <Strength label={type} value={strength} onChange={setStrength} />
        <p aria-hidden="true">{STRENGTHS[strength - 1]}</p>
      </div>
    </div>
  );
}
