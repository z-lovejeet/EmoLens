'use client';

import { useState } from 'react';
import { StagePose } from '@/stage/StageCanvas';
import { Breathe } from './Breathe';
import styles from './Crisis.module.css';

/**
 * Shown the moment something sounds like danger.
 * The numbers come first, large and still. Nothing here waits for an animation.
 */
export function Crisis({ onDone }: { onDone: () => void }) {
  const [breathing, setBreathing] = useState(false);
  return (
    <main id="main" className={styles.page}>
      <StagePose pose={{ show: false }} />
      <h1 className={styles.title}>You deserve support right now</h1>
      <p className={styles.lead}>
        What you shared sounds serious. You don&rsquo;t have to explain it perfectly. Someone will answer, any time, for free.
      </p>
      <ul className={styles.ways}>
        <li>
          <a href="tel:988">
            <strong>Call 988</strong>
            <span>Talk to someone at the Suicide and Crisis Lifeline</span>
          </a>
        </li>
        <li>
          <a href="sms:988">
            <strong>Text 988</strong>
            <span>The same people, if talking is too much</span>
          </a>
        </li>
        <li>
          <a href="sms:741741&body=HOME">
            <strong>Text HOME to 741741</strong>
            <span>Message a counselor at Crisis Text Line</span>
          </a>
        </li>
      </ul>
      <p className={styles.where}>
        These work in the US. Anywhere else,{' '}
        <a className="link" href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">find a helpline in your country</a>
        . If you&rsquo;re in danger right now, call your local emergency number.
      </p>

      <section className={styles.after} aria-label="Other things you can do">
        {breathing ? (
          <Breathe />
        ) : (
          <button type="button" className="button quiet" onClick={() => setBreathing(true)}>Breathe with me for a minute</button>
        )}
        <button type="button" className="link" onClick={onDone}>This isn&rsquo;t what I meant, go back to the check-in</button>
      </section>
    </main>
  );
}
