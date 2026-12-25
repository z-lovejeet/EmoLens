'use client';

import { useEffect } from 'react';
import { BODY_PARTS, useCheckinStore, zoneLabel, type ZoneId } from '@/lib/store/checkinStore';
import { anchorOf } from '@/stage/figure';
import { useStage } from '@/stage/stageStore';
import styles from './BodyIndex.module.css';

/** A pen ring round every place that has been marked. */
const Circled = () => (
  <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
    <path pathLength={1} d="M52 3.4C76 2.2 97.6 7.6 97.4 19.4 97.2 31.8 74 37 49.6 36.8 24 36.6 2.8 31.6 2.6 20.2 2.4 8.4 25 3 58 3.8" />
  </svg>
);

/** The whole body as a list. Everything the figure can do, without needing to see or touch it. */
export function BodyIndex({ onPick }: { onPick?: () => void }) {
  const marks = useCheckinStore((s) => s.marks);
  const openZone = useCheckinStore((s) => s.openZone);
  const figure = useStage((s) => s.figure);
  const marked = new Set(marks.map((m) => m.zone));
  const point = (zone: ZoneId | null) =>
    useStage.getState().setPointed(zone && { zone, ...anchorOf(figure, zone) });

  useEffect(() => () => useStage.getState().setPointed(null), []);

  const item = (zone: ZoneId, text: string) => (
    <button
      type="button"
      className={styles.zone}
      data-zone={zone}
      data-marked={marked.has(zone)}
      aria-label={marked.has(zone) ? `${zoneLabel(zone)}, marked` : zoneLabel(zone)}
      onClick={() => {
        openZone(zone);
        onPick?.();
      }}
      onPointerEnter={() => point(zone)}
      onPointerLeave={() => point(null)}
      onFocus={() => point(zone)}
      onBlur={() => point(null)}
    >
      {text}
      {marked.has(zone) && <Circled />}
    </button>
  );

  return (
    <ul className={styles.index} aria-label="Body areas">
      {BODY_PARTS.map(({ part, label, zones }) => (
        <li key={part} className={styles.row}>
          {zones.length === 1 ? (
            item(zones[0], label)
          ) : (
            <>
              <span className={styles.part}>{label}</span>
              {item(zones[0], 'left')}
              {item(zones[1], 'right')}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
