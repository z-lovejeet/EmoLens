'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { RingArt } from '@/components/ui/RingArt';
import { useCheckinStore } from '@/lib/store/checkinStore';
import { fingerprint } from '@/lib/utils/fingerprint';
import styles from './Suggestions.module.css';

const MOST_TRIES = 2;
const fitOf = (confidence: number) => (confidence >= 0.75 ? 'Strong fit' : confidence >= 0.5 ? 'Possible' : 'Worth a look');

interface Props {
  problem: string;
  onChoose: (word: string) => void;
  onAgain: () => void;
  onStartOver: () => void;
}

export function Suggestions({ problem, onChoose, onAgain, onStartOver }: Props) {
  const { suggestions, validationMessage, usedFallback, remapCount, marks } = useCheckinStore();
  const [open, setOpen] = useState(0);
  const [ownOpen, setOwnOpen] = useState(false);
  const [own, setOwn] = useState('');
  const canRetry = remapCount < MOST_TRIES && !problem;
  const showOwn = ownOpen || !canRetry;

  const submitOwn = (e: FormEvent) => {
    e.preventDefault();
    if (own.trim()) onChoose(own.trim());
  };

  return (
    <div className={styles.page}>
      <RingArt className={styles.map} layers={fingerprint(marks)} live />
      <h1 className={styles.title}>{remapCount ? 'What about these?' : 'These might fit'}</h1>
      {validationMessage && <p className={styles.lead}>{validationMessage}</p>}
      {usedFallback && (
        <p className={styles.plain}>
          The AI didn&rsquo;t answer this time, so these come from our standard list. They&rsquo;re less personal than usual.
        </p>
      )}

      <ol className={styles.list}>
        {suggestions.map((s, i) => {
          const isOpen = open === i;
          return (
            <li key={s.emotion} className={styles.item} data-open={isOpen}>
              <h2>
                <button type="button" className={styles.word} aria-expanded={isOpen} aria-controls={`fit-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}>
                  <span>{s.emotion}</span>
                  <small>{fitOf(s.confidence)}</small>
                </button>
              </h2>
              <div id={`fit-${i}`} className={styles.fold} inert={!isOpen}>
                <div>
                  <p className={styles.explain}>{s.explanation}</p>
                  <div className={styles.more}>
                    <div>
                      <h3>In your body</h3>
                      <p>{s.bodyConnection}</p>
                    </div>
                    {!!s.possibleCauses?.length && (
                      <div>
                        <h3>Often comes from</h3>
                        <ul>
                          {s.possibleCauses.map((cause) => (
                            <li key={cause}>{cause}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <Button onClick={() => onChoose(s.emotion)}>This one fits</Button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <section className={styles.other} aria-label="If none of these fit">
        {problem && <p className={styles.plain} role="alert">{problem}</p>}
        {showOwn ? (
          <form className={styles.own} onSubmit={submitOwn}>
            <label htmlFor="own-feeling">Use your own word</label>
            <div>
              <input id="own-feeling" value={own} onChange={(e) => setOwn(e.target.value)} maxLength={100} autoComplete="off" placeholder="I think I feel…" />
              <Button type="submit" variant="quiet" disabled={!own.trim()}>Use this word</Button>
            </div>
          </form>
        ) : (
          <div className={styles.choices}>
            <Button variant="quiet" onClick={onAgain}>None of these fit</Button>
            <Button variant="plain" onClick={() => setOwnOpen(true)}>Use my own word</Button>
          </div>
        )}
        <button type="button" className={`link ${styles.over}`} onClick={onStartOver}>Start over</button>
      </section>
    </div>
  );
}
