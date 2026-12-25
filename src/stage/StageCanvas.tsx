'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useComfort } from '@/lib/store/comfortStore';
import type { Stage } from './Stage';
import { useStage, type Pose } from './stageStore';
import styles from './StageCanvas.module.css';

/* The live stage, so labels elsewhere on the page can pin themselves to it. */
let live: Stage | null = null;
const watchers = new Set<() => void>();
const announce = (stage: Stage | null) => {
  live = stage;
  watchers.forEach((run) => run());
};
const watch = (run: () => void) => {
  watchers.add(run);
  return () => void watchers.delete(run);
};

/** One canvas for the whole site. Pages only say how the figure should stand. */
export function StageCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useStage((s) => s.pose.show);

  useEffect(() => {
    let stage: Stage | null = null;
    let left = false;
    const stop: (() => void)[] = [];
    const store = useStage.getState();
    try {
      const saved = localStorage.getItem('emolens-figure');
      if (saved === 'one' || saved === 'two') store.setFigure(saved);
    } catch {
      // Storage is blocked: start with the first figure.
    }

    import('./Stage')
      .then(({ Stage }) => {
        if (left || !canvas.current) return;
        stage = new Stage(canvas.current, {
          onStatus: store.setStatus,
          onHover: store.setHover,
          onTouch: (touch) => useStage.getState().onTouch?.(touch),
        });
        const s = useStage.getState();
        const comfort = useComfort.getState();
        stage.setLight(comfort.light);
        stage.setStill(comfort.motion === 'still');
        stage.setPose(s.pose);
        stage.setMarks(s.marks);
        stage.setReading(s.reading);
        stage.setFigure(s.figure);
        stop.push(
          useStage.subscribe((now, was) => {
            if (now.pose !== was.pose) stage?.setPose(now.pose);
            if (now.marks !== was.marks) stage?.setMarks(now.marks);
            if (now.reading !== was.reading) stage?.setReading(now.reading);
            if (now.pointed !== was.pointed) stage?.setPointed(now.pointed);
            if (now.figure !== was.figure) stage?.setFigure(now.figure);
          }),
          useComfort.subscribe((now, was) => {
            if (now.light !== was.light) stage?.setLight(now.light);
            if (now.motion !== was.motion) stage?.setStill(now.motion === 'still');
          }),
        );
        announce(stage);
      })
      .catch((error) => {
        // No WebGL, or it crashed: pages fall back to the list of body areas.
        console.error('[stage]', error);
        if (!left) store.setStatus('failed');
      });

    return () => {
      left = true;
      stop.forEach((run) => run());
      if (stage) {
        if (live === stage) announce(null);
        stage.dispose();
      }
    };
  }, []);

  return <canvas ref={canvas} className={styles.canvas} data-shown={shown} aria-hidden="true" />;
}

/** Tells the stage how to stand for as long as this is on the page. */
export function StagePose({ pose }: { pose: Partial<Pose> }) {
  const key = JSON.stringify(pose);
  useEffect(() => {
    useStage.getState().setPose(JSON.parse(key));
  }, [key]);
  return null;
}

/** Pins an element to a point on the body. The element should sit at 0,0. */
export function usePinned<T extends HTMLElement>(at: number[] | null, n: number[] | null) {
  const ref = useRef<T>(null);
  const stage = useSyncExternalStore(watch, () => live, () => null);
  const point = at && n ? [...at, ...n].join() : '';
  useEffect(() => {
    if (!stage || !ref.current || !point) return;
    const v = point.split(',').map(Number);
    return stage.track(point, ref.current, v.slice(0, 3), v.slice(3));
  }, [stage, point]);
  return ref;
}
