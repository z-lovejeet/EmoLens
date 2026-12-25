import { useEffect } from 'react';
import { useCheckinStore } from '@/lib/store/checkinStore';
import { anchorOf } from '@/stage/figure';
import { useStage } from '@/stage/stageStore';

/** Draws the current check-in on the figure, where each place was touched. */
export function useMapOnStage() {
  const marks = useCheckinStore((s) => s.marks);
  const spots = useCheckinStore((s) => s.spots);
  const figure = useStage((s) => s.figure);
  const setMarks = useStage((s) => s.setMarks);
  useEffect(() => {
    setMarks(
      marks.map(({ zone, sensations }) => {
        const anchor = anchorOf(figure, zone);
        return { zone, ...anchor, ...spots[zone], reach: anchor.reach, layers: sensations };
      }),
    );
  }, [marks, spots, figure, setMarks]);
}
