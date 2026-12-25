'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Felt } from '@/components/ui/Felt';
import { Sheet } from '@/components/ui/Sheet';
import { TouchLabel } from '@/components/ui/TouchLabel';
import { useWide } from '@/hooks/useWide';
import { CheckinError, readMap } from '@/lib/checkin';
import { useCheckinStore, zoneLabel } from '@/lib/store/checkinStore';
import { anchorOf, isRearZone } from '@/stage/figure';
import { StagePose } from '@/stage/StageCanvas';
import { useStage, type Pose } from '@/stage/stageStore';
import { BodyIndex } from './BodyIndex';
import styles from './Checkin.module.css';
import { Reading } from './Reading';
import { useMapOnStage } from './useMapOnStage';
import { ZonePanel } from './ZonePanel';

export function Checkin() {
  const router = useRouter();
  const wide = useWide();
  const { marks, spots, open, note, openZone, setNote } = useCheckinStore();
  const { figure, status, setFigure, setOnTouch } = useStage();
  const [back, setBack] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState('');
  const work = useRef<AbortController | null>(null);
  const flat = status === 'failed'; // no 3D here: the list does everything

  useMapOnStage();
  useEffect(() => {
    setOnTouch((touch) => openZone(touch.zone, { at: touch.at, n: touch.n }));
    return () => setOnTouch(null);
  }, [setOnTouch, openZone]);
  useEffect(() => () => work.current?.abort(), []);

  const submit = async () => {
    const run = new AbortController();
    work.current = run;
    setProblem('');
    setReading(true);
    try {
      await readMap(run.signal);
      router.push('/results');
    } catch (error) {
      // Stopped or failed, the wait is over: never leave someone looking at it.
      if (work.current === run) setReading(false);
      if (run.signal.aborted) return;
      console.error('[checkin]', error);
      setProblem(error instanceof CheckinError ? error.message : 'That didn’t work. Your map is still here, so you can try again.');
    }
  };
  const stop = () => {
    work.current?.abort();
    setReading(false);
  };

  const spot = open ? (spots[open] ?? anchorOf(figure, open, isRearZone(open))) : null;
  const reach = open ? anchorOf(figure, open).reach : 0;
  const pose: Partial<Pose> = reading
    ? {
        show: true, look: [0, 0.86, 0], span: { height: 2, width: 0.9 }, turn: 0, tilt: 0.05, floor: 1, pace: 1.3,
        inset: wide ? { top: 70, right: 0, bottom: 20, left: 0.3 } : { top: 64, right: 0, bottom: 280, left: 0 },
      }
    : spot
      ? {
          show: true, drag: true, touch: true, floor: 1, pace: 0.85, tilt: 0.04,
          look: [spot.at[0], spot.at[1], spot.at[2]],
          span: { height: Math.max(reach * 5.4, 0.42), width: Math.max(reach * 4, 0.34) },
          turn: -Math.atan2(spot.n[0], spot.n[2]) * 0.86,
          inset: wide ? { top: 80, right: Math.min(528, window.innerWidth * 0.46), bottom: 20, left: 20 } : { top: 60, right: 0, bottom: 0.6, left: 0 },
        }
      : {
          show: true, look: [0, 0.86, 0], span: { height: 1.94, width: 0.86 }, turn: back ? Math.PI : 0, tilt: 0.05,
          drag: true, touch: true, floor: 1, pace: 1,
          inset: wide ? { top: 84, right: 0.27, bottom: 84, left: 0.27 } : { top: 146, right: 0, bottom: marks.length ? 292 : 96, left: 0 },
        };

  return (
    <main id="main" className={styles.page} data-focus={reading ? 'reading' : open ? 'zone' : 'body'} data-flat={flat}>
      <StagePose pose={pose} />
      {!reading && <TouchLabel />}

      {reading ? (
        <Reading title="Reading your map" onStop={stop} />
      ) : (
        <>
          <section className={styles.guide}>
            <h1 className={styles.title}>{marks.length ? 'Anywhere else?' : 'Where do you feel something?'}</h1>
            <p className={styles.hint}>
              {flat ? 'Pick a place from the list.' : 'Touch the figure or use the list. Drag to turn it.'}
            </p>
            <div className={styles.index}>
              <BodyIndex />
            </div>
          </section>

          <div className={styles.view}>
            <Button variant="quiet" small className={styles.listButton} onClick={() => setListOpen(true)}>List</Button>
            {!flat && (
              <>
                <Button variant="quiet" small onClick={() => setBack(!back)}>{back ? 'See the front' : 'See the back'}</Button>
                <Button variant="quiet" small onClick={() => setFigure(figure === 'one' ? 'two' : 'one')}>Change figure</Button>
              </>
            )}
          </div>

          {marks.length > 0 && (
            <section className={styles.finish} aria-label="Your map so far">
              <ul className={styles.marks}>
                {marks.map(({ zone, sensations }) => (
                  <li key={zone}>
                    <button type="button" className={styles.mark} onClick={() => openZone(zone)} aria-label={`Change ${zoneLabel(zone)}: ${sensations.map((s) => s.type).join(', ')}`}>
                      <span className={styles.markZone}>{zoneLabel(zone)}</span>
                      <span className={styles.markWords}>
                        {sensations.map(({ type }) => (
                          <Felt key={type} type={type} />
                        ))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {noteOpen || note ? (
                <div className={styles.note}>
                  <label htmlFor="note">What&rsquo;s going on right now? (optional)</label>
                  <textarea
                    id="note"
                    rows={3}
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Just had a test, the bus was loud…"
                  />
                </div>
              ) : (
                <button type="button" className={`link ${styles.addNote}`} onClick={() => setNoteOpen(true)}>
                  Add a note about what&rsquo;s going on
                </button>
              )}
              {problem && <p className={styles.problem} role="alert">{problem}</p>}
              <Button className={styles.submit} onClick={submit}>Find words that fit</Button>
            </section>
          )}

          <Sheet open={listOpen} onClose={() => setListOpen(false)} title="Body areas">
            <BodyIndex onPick={() => setListOpen(false)} />
          </Sheet>
          {open && <ZonePanel key={open} zone={open} />}
        </>
      )}
    </main>
  );
}
