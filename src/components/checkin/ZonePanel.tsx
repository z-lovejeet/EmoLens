'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Felt } from '@/components/ui/Felt';
import { Strength, STRENGTHS } from '@/components/ui/Strength';
import { getSensationsForZone } from '@/constants/sensations';
import { useCheckinStore, zoneLabel, type ZoneId } from '@/lib/store/checkinStore';
import styles from './ZonePanel.module.css';

/** What a place on the body is like, and how strongly. */
export function ZonePanel({ zone }: { zone: ZoneId }) {
  const { marks, toggleSensation, setIntensity, clearZone, closeZone } = useCheckinStore();
  const panel = useRef<HTMLElement>(null);
  const [own, setOwn] = useState('');
  const label = zoneLabel(zone);
  const chosen = marks.find((m) => m.zone === zone)?.sensations ?? [];
  const known = getSensationsForZone(zone);
  const extra = chosen.filter((c) => !known.some((k) => k.type === c.type));

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeZone();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      // Hand focus back to the list, at the place they were working on.
      document.querySelector<HTMLElement>(`[data-zone="${zone}"]`)?.focus({ preventScroll: true });
    };
  }, [zone, closeZone]);

  const addOwn = (e: FormEvent) => {
    e.preventDefault();
    const word = own.trim();
    if (word && !chosen.some((c) => c.type.toLowerCase() === word.toLowerCase())) toggleSensation(zone, word);
    setOwn('');
  };

  return (
    <section ref={panel} className={styles.panel} tabIndex={-1} aria-label={`${label}: what it’s like`} data-solid>
      <div className={styles.scroll}>
        <h2 className={styles.title}>{label}</h2>
        <p className={styles.hint}>What is it like here? Pick as many as you want.</p>

        <ul className={styles.words}>
          {[...known, ...extra.map((e) => ({ type: e.type, description: 'Your own word' }))].map(({ type, description }) => {
            const on = chosen.some((c) => c.type === type);
            return (
              <li key={type}>
                <button type="button" className={styles.word} aria-pressed={on} title={description} onClick={() => toggleSensation(zone, type)}>
                  <Felt type={type} live={on} />
                </button>
              </li>
            );
          })}
        </ul>

        {chosen.length > 0 && (
          <div className={styles.levels}>
            <h3 className={styles.levelsTitle}>How strong is it?</h3>
            {chosen.map(({ type, intensity }) => (
              <div key={type} className={styles.level}>
                <p>
                  <Felt type={type} className={styles.levelWord} />
                  <span>
                    <strong aria-hidden="true">{STRENGTHS[intensity - 1]}.</strong> {known.find((k) => k.type === type)?.description}
                  </span>
                </p>
                <Strength label={type} value={intensity} onChange={(n) => setIntensity(zone, type, n)} />
              </div>
            ))}
          </div>
        )}

        <form className={styles.own} onSubmit={addOwn}>
          <label htmlFor="own-word">Something else</label>
          <div>
            <input
              id="own-word"
              value={own}
              onChange={(e) => setOwn(e.target.value)}
              maxLength={30}
              autoComplete="off"
              placeholder="Type your own word"
            />
            <Button type="submit" variant="quiet" small disabled={!own.trim()}>Add</Button>
          </div>
        </form>
      </div>

      <div className={styles.foot}>
        <Button onClick={closeZone}>{chosen.length ? 'Done' : 'Back to the body'}</Button>
        {chosen.length > 0 && (
          <Button variant="plain" onClick={() => clearZone(zone)}>Clear</Button>
        )}
      </div>
    </section>
  );
}
