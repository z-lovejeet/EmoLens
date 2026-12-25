'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Felt } from '@/components/ui/Felt';
import { RingArt } from '@/components/ui/RingArt';
import { TouchLabel } from '@/components/ui/TouchLabel';
import { useCheckinStore, type ZoneId } from '@/lib/store/checkinStore';
import { useStill } from '@/lib/store/comfortStore';
import { anchorOf } from '@/stage/figure';
import { usePinned } from '@/stage/StageCanvas';
import { useStage } from '@/stage/stageStore';
import { useHere, useMarks } from './Chapter';
import styles from './Hero.module.css';

/* What the figure shows by itself, one after another. */
const SHOWN: { zone: ZoneId; type: string; intensity: number; wordAt: number }[] = [
  { zone: 'chest', type: 'Tight', intensity: 4, wordAt: 1.075 },
  { zone: 'head', type: 'Foggy', intensity: 4, wordAt: 1.29 },
  { zone: 'stomach', type: 'Churning', intensity: 4, wordAt: 1.2 },
  { zone: 'throat', type: 'Lump', intensity: 3, wordAt: 1.34 },
  { zone: 'chest', type: 'Racing', intensity: 5, wordAt: 1.07 },
];

export function Hero() {
  const router = useRouter();
  const here = useHere();
  const still = useStill();
  const status = useStage((s) => s.status);
  const ready = status === 'ready';
  const figure = useStage((s) => s.figure);
  const [turn, setTurn] = useState(0);
  const { zone, type, intensity, wordAt } = SHOWN[turn % SHOWN.length];

  useEffect(() => {
    if (!here || !ready || still) return;
    const timer = setInterval(() => setTurn((n) => n + 1), 5200);
    return () => clearInterval(timer);
  }, [here, ready, still]);

  // Touching the body here starts a check-in at that exact spot.
  useEffect(() => {
    if (!here) return;
    const { setOnTouch } = useStage.getState();
    setOnTouch((touch) => {
      useCheckinStore.getState().openZone(touch.zone, { at: touch.at, n: touch.n });
      router.push('/checkin');
    });
    return () => setOnTouch(null);
  }, [here, router]);

  useMarks([{ zone, layers: [{ type, intensity }] }], here && ready);

  // The word is written on the chest, where there is room for it.
  const pin = usePinned<HTMLDivElement>([0, wordAt, anchorOf(figure, 'chest').at[2]], [0, 0, 1]);

  return (
    <div className={styles.hero}>
      {/* Printed on the wall, behind the figure. */}
      <h1 className={styles.title}>
        <span>Where</span> <span>do you</span> <span>feel it?</span>
      </h1>

      {/* No 3D on this device: the rings still say it. */}
      {status === 'failed' && <RingArt className={styles.flat} layers={[{ type: 'Tight', intensity: 4 }, { type: 'Buzzing', intensity: 3 }]} live />}

      <div ref={pin} className={styles.pin} data-on={here && ready} aria-hidden="true">
        <Felt key={turn} type={type} live className={styles.word} />
      </div>

      <div className={styles.intro}>
        <p>
          A feeling can be hard to name when a tight chest or a buzzing head is easy to point at. Touch the body, say what
          it&rsquo;s like, and get words that might fit.
        </p>
        <div className={styles.actions}>
          <ButtonLink href="/checkin">Start a check-in</ButtonLink>
          <ButtonLink href="#why" variant="plain">Why start with the body?</ButtonLink>
        </div>
      </div>
      {here && <TouchLabel />}
    </div>
  );
}
