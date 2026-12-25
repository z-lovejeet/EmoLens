'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Felt } from '@/components/ui/Felt';
import { RingArt } from '@/components/ui/RingArt';
import { useWide } from '@/hooks/useWide';
import { getAllCardsLocal, saveCardLocal } from '@/lib/db/local/cardOperations';
import { zoneLabel, type ZoneId } from '@/lib/store/checkinStore';
import { useDictionaryStore, type DictionaryLocalEntry } from '@/lib/store/dictionaryStore';
import { useToastStore } from '@/lib/store/toastStore';
import { fingerprintOf } from '@/lib/utils/fingerprint';
import { anchorOf, isRearZone, ZONE_ORDER } from '@/stage/figure';
import { StagePose } from '@/stage/StageCanvas';
import { useStage } from '@/stage/stageStore';
import styles from './Words.module.css';

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Wears a saved word on the figure. */
function useWordOnStage(entry: DictionaryLocalEntry | undefined) {
  const figure = useStage((s) => s.figure);
  const setMarks = useStage((s) => s.setMarks);
  useEffect(() => {
    const known = (entry?.body_patterns ?? []).filter((p) => ZONE_ORDER.includes(p.zone as ZoneId));
    setMarks(
      known.map((p) => ({
        zone: p.zone as ZoneId,
        ...anchorOf(figure, p.zone as ZoneId),
        layers: p.sensations.slice(0, 3).map((type) => ({ type, intensity: Math.min(5, Math.max(1, Math.round(p.avgIntensity))) })),
      })),
    );
  }, [entry, figure, setMarks]);
}

export function Words() {
  const router = useRouter();
  const wide = useWide();
  const toast = useToastStore((s) => s.show);
  const { entries, isLoaded, error, loadFromLocal, refresh } = useDictionaryStore();
  const [open, setOpen] = useState<string | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    void loadFromLocal();
  }, [loadFromLocal]);

  const shown = entries.find((e) => e.id === (near ?? open)) ?? entries[0];
  useWordOnStage(shown);
  const rear = !!shown?.body_patterns.length && shown.body_patterns.every((p) => isRearZone(p.zone as ZoneId));

  const showCard = async (entry: DictionaryLocalEntry) => {
    setOpening(true);
    try {
      const saved = (await getAllCardsLocal()).findLast((c) => c.emotion.toLowerCase() === entry.emotion.toLowerCase());
      const id = saved?.id ?? crypto.randomUUID();
      if (!saved) {
        const strength = Math.max(0, ...entry.body_patterns.map((p) => p.avgIntensity));
        await saveCardLocal({
          id,
          checkin_id: null,
          emotion: entry.emotion,
          intensity_level: strength >= 4 ? 'strong' : strength >= 2.5 ? 'moderate' : 'mild',
          what_helps_me: entry.effective_coping.length ? entry.effective_coping.slice(0, 5) : ['Give me some time', 'Somewhere quiet, if you can'],
          validation_message: null,
          created_at: new Date().toISOString(),
          synced: false,
          synced_at: null,
        });
      }
      router.push(`/card/${id}`);
    } catch (problem) {
      console.error('[words]', problem);
      toast('That card couldn’t be opened. This browser may be blocking storage.', 'error');
      setOpening(false);
    }
  };

  const total = entries.reduce((sum, e) => sum + e.frequency, 0);
  const since = entries.length ? entries.reduce((a, e) => (e.first_identified < a ? e.first_identified : a), entries[0].first_identified) : '';

  return (
    <main id="main" className={styles.page}>
      <StagePose
        pose={{
          show: wide, look: [0, 0.86, 0], span: { height: 1.98, width: 0.8 }, turn: rear ? Math.PI - 0.3 : 0.28, tilt: 0.05,
          drag: true, floor: 1, pace: 1.1, inset: { top: 70, right: 0.01, bottom: 20, left: 0.61 },
        }}
      />
      <h1 className={styles.title}>My words</h1>

      {error && (
        <div className={styles.lead}>
          <p role="alert">Your words couldn&rsquo;t be opened. This browser may be blocking storage, for example in a private window.</p>
          <Button className={styles.first} variant="quiet" onClick={() => void refresh()}>Try again</Button>
        </div>
      )}

      {isLoaded && entries.length === 0 && (
        <>
          <p className={styles.lead}>Nothing here yet. When a word fits, save it and it shows up here, with what it was like and what helped.</p>
          <ButtonLink href="/checkin" className={styles.first}>Start a check-in</ButtonLink>
        </>
      )}

      {entries.length > 0 && (
        <>
          <p className={styles.lead}>
            {count(entries.length, 'word')} from {count(total, 'check-in')} since {day(since)}.
          </p>
          <ul className={styles.list}>
            {entries.map((entry, i) => {
              const isOpen = open === entry.id;
              const { emotion, frequency, body_patterns, effective_coping, ineffective_coping, first_identified, last_identified } = entry;
              return (
                <li key={entry.id} className={styles.item} data-open={isOpen} onPointerEnter={() => setNear(entry.id)} onPointerLeave={() => setNear(null)}>
                  <h2>
                    <button type="button" className={styles.word} aria-expanded={isOpen} aria-controls={`word-${i}`} onClick={() => setOpen(isOpen ? null : entry.id)}>
                      <RingArt className={styles.art} layers={fingerprintOf(body_patterns)} live={isOpen} seed={i + 1} fill={0.84} />
                      <span>{emotion}</span>
                      <small>{count(frequency, 'time')}</small>
                    </button>
                  </h2>
                  <div id={`word-${i}`} className={styles.fold} inert={!isOpen}>
                    <div>
                      <dl className={styles.facts}>
                        <div>
                          <dt>In my body</dt>
                          {body_patterns.map((p) => (
                            <dd key={p.zone} className={styles.place}>
                              {zoneLabel(p.zone)}{' '}
                              {p.sensations.map((type) => (
                                <Felt key={type} type={type} className={styles.felt} />
                              ))}
                            </dd>
                          ))}
                        </div>
                        {effective_coping.length > 0 && (
                          <div>
                            <dt>What helped</dt>
                            {effective_coping.map((name) => <dd key={name}>{name}</dd>)}
                          </div>
                        )}
                        {ineffective_coping.length > 0 && (
                          <div>
                            <dt>What didn&rsquo;t</dt>
                            {ineffective_coping.map((name) => <dd key={name}>{name}</dd>)}
                          </div>
                        )}
                        <div>
                          <dt>When</dt>
                          <dd>{frequency > 1 ? `First on ${day(first_identified)}, last on ${day(last_identified)}` : day(first_identified)}</dd>
                        </div>
                      </dl>
                      <Button variant="quiet" small disabled={opening} onClick={() => void showCard(entry)}>Show the card</Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <ButtonLink href="/checkin" className={styles.first}>New check-in</ButtonLink>
        </>
      )}
    </main>
  );
}
