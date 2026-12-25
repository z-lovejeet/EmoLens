'use client';

import { useEffect, useRef } from 'react';
import { zoneLabel } from '@/lib/store/checkinStore';
import { useStage } from '@/stage/stageStore';
import styles from './TouchLabel.module.css';

/** Names the part of the body under the pointer. */
export function TouchLabel() {
  const ref = useRef<HTMLDivElement>(null);
  const zone = useStage((s) => s.hover?.zone ?? null);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (ref.current) ref.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);
  useEffect(() => {
    document.documentElement.toggleAttribute('data-over-body', !!zone);
    return () => document.documentElement.removeAttribute('data-over-body');
  }, [zone]);

  return (
    <div ref={ref} className={styles.label} data-on={!!zone} aria-hidden="true">
      <span>{zone ? zoneLabel(zone) : ''}</span>
    </div>
  );
}
