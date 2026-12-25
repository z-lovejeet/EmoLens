'use client';

import { useId } from 'react';
import type { CopingStrategy } from '@/lib/ai/state';
import { stepsOf } from '@/lib/checkin';
import { Breathe, rhythmOf } from './Breathe';
import styles from './Strategy.module.css';

interface Props {
  strategy: CopingStrategy;
  open: boolean;
  onToggle: () => void;
  helped?: boolean;
  onRate: (helped: boolean) => void;
}

export function Strategy({ strategy, open, onToggle, helped, onRate }: Props) {
  const id = useId();
  const { name, category, shortDescription, fullInstructions, matchReason } = strategy;
  const steps = stepsOf(fullInstructions);
  const rhythm = category === 'breathing' ? rhythmOf(steps) : null;
  return (
    <li className={styles.item} data-open={open}>
      <h3>
        <button type="button" className={styles.name} aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <span>{name}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16" /><path className={styles.up} d="M12 4v16" /></svg>
        </button>
      </h3>
      <p className={styles.short}>{shortDescription}</p>
      <div id={id} className={styles.fold} inert={!open}>
        <div>
          {rhythm && open && <div className={styles.breathe}><Breathe rhythm={rhythm} /></div>}
          {steps.length > 1 ? (
            <ol className={styles.steps}>
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          ) : (
            <p className={styles.only}>{steps[0]}</p>
          )}
          {matchReason && <p className={styles.why}>{matchReason}</p>}
          <div className={styles.rate} role="group" aria-label={`Did ${name} help?`}>
            <span>Did it help?</span>
            <button type="button" aria-pressed={helped === true} onClick={() => onRate(true)}>Yes</button>
            <button type="button" aria-pressed={helped === false} onClick={() => onRate(false)}>Not really</button>
          </div>
        </div>
      </div>
    </li>
  );
}
