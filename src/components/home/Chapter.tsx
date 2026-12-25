'use client';

import { createContext, useContext, useEffect, useRef, useState, type ComponentProps } from 'react';
import { useWide } from '@/hooks/useWide';
import type { ZoneId } from '@/lib/store/checkinStore';
import { anchorOf } from '@/stage/figure';
import { useStage, type Pose } from '@/stage/stageStore';

export interface PlainMark {
  zone: ZoneId;
  layers: { type: string; intensity: number }[];
}

interface Props extends ComponentProps<'section'> {
  /** How the figure stands while this section is being read. */
  wide: Partial<Pose>;
  narrow: Partial<Pose>;
  /** Leave out when something inside the section sets the marks itself. */
  marks?: PlainMark[];
}

const Here = createContext(false);
/** Is the surrounding chapter the one being read? */
export const useHere = () => useContext(Here);

export function useMarks(marks: PlainMark[] | undefined, active: boolean) {
  const figure = useStage((s) => s.figure);
  const key = marks ? JSON.stringify(marks) : '';
  useEffect(() => {
    if (!active || !key) return;
    const plain = JSON.parse(key) as PlainMark[];
    useStage.getState().setMarks(
      plain.map(({ zone, layers }) => ({ zone, layers, ...anchorOf(figure, zone) })),
    );
  }, [active, key, figure]);
}

export function Chapter({ wide, narrow, marks, children, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [here, setHere] = useState(false);
  const isWide = useWide();
  const pose = JSON.stringify(isWide ? wide : narrow);

  useEffect(() => {
    if (!ref.current) return;
    // A chapter is "here" while it covers the middle of the screen.
    const sight = new IntersectionObserver(([entry]) => setHere(entry.isIntersecting), { rootMargin: '-50% 0px -50% 0px' });
    sight.observe(ref.current);
    return () => sight.disconnect();
  }, []);

  useEffect(() => {
    if (here) useStage.getState().setPose(JSON.parse(pose));
  }, [here, pose]);
  useMarks(marks, here);

  return (
    <section ref={ref} {...rest}>
      <Here.Provider value={here}>{children}</Here.Provider>
    </section>
  );
}
