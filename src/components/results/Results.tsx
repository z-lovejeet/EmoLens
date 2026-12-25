'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Reading } from '@/components/checkin/Reading';
import { useMapOnStage } from '@/components/checkin/useMapOnStage';
import { useWide } from '@/hooks/useWide';
import { CheckinError, chooseWord, tryOtherWords } from '@/lib/checkin';
import { useCheckinStore } from '@/lib/store/checkinStore';
import { anchorOf, isRearZone } from '@/stage/figure';
import { StagePose } from '@/stage/StageCanvas';
import { useStage, type Pose } from '@/stage/stageStore';
import { Crisis } from './Crisis';
import { Outcome } from './Outcome';
import { Suggestions } from './Suggestions';

export function Results() {
  const router = useRouter();
  const wide = useWide();
  const figure = useStage((s) => s.figure);
  const { marks, suggestions, selectedEmotion, copingStrategies, isCrisis, leaveCrisis, reset } = useCheckinStore();
  const [work, setWork] = useState<'choosing' | 'again' | null>(null);
  const [problem, setProblem] = useState('');
  const run = useRef<AbortController | null>(null);
  const chosen = !!selectedEmotion && copingStrategies.length > 0;
  const empty = !isCrisis && !chosen && suggestions.length === 0;

  useMapOnStage();
  useEffect(() => {
    if (empty) router.replace('/checkin');
  }, [empty, router]);
  useEffect(() => () => run.current?.abort(), []);

  const attempt = async (kind: 'choosing' | 'again', job: (signal: AbortSignal) => Promise<void>, fallback: string) => {
    const control = new AbortController();
    run.current = control;
    setProblem('');
    setWork(kind);
    try {
      await job(control.signal);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (error) {
      if (!control.signal.aborted) {
        console.error('[results]', error);
        setProblem(error instanceof CheckinError && kind === 'choosing' ? error.message : fallback);
      }
    }
    // Done, stopped or failed, the wait is over: never leave someone looking at it.
    if (run.current === control) setWork(null);
  };
  const choose = (word: string) =>
    attempt('choosing', (signal) => chooseWord(word, signal), 'That didn’t work. Your words are still here, so you can try again.');
  const again = () =>
    attempt('again', tryOtherWords, 'It couldn’t find other words this time. You can use your own word instead.');
  const startOver = () => {
    reset();
    router.push('/checkin');
  };

  // Leaving with nothing to show sends them back to the check-in, map intact.
  if (isCrisis) return <Crisis onDone={leaveCrisis} />;
  if (empty) return <main id="main" style={{ minHeight: '100svh' }} />;

  // Frame the part of the body that was marked.
  const low = Math.min(1.7, ...marks.map((m) => anchorOf(figure, m.zone).at[1]));
  const rear = marks.length > 0 && marks.every((m) => isRearZone(m.zone));
  const whole = low < 0.86 || !!work;
  const pose: Partial<Pose> = {
    show: wide || !!work,
    look: whole ? [0, 0.86, 0] : [0, 1.28, 0],
    span: whole ? { height: 1.98, width: 0.8 } : { height: 0.98, width: 0.66 },
    turn: rear ? Math.PI - 0.35 : 0.34,
    tilt: whole ? 0.05 : 0,
    floor: whole ? 1 : 0,
    drag: true,
    pace: 1.2,
    inset: work
      ? wide ? { top: 70, right: 0, bottom: 20, left: 0.3 } : { top: 64, right: 0, bottom: 280, left: 0 }
      : { top: whole ? 70 : 60, right: 0.01, bottom: whole ? 20 : 0, left: 0.61 },
  };

  return (
    <main id="main">
      <StagePose pose={pose} />
      {work ? (
        <div style={{ minHeight: '100svh' }}>
          <Reading
            title={work === 'choosing' ? 'Finding what might help' : 'Looking for other words'}
            onStop={() => {
              run.current?.abort();
              setWork(null);
            }}
          />
        </div>
      ) : chosen ? (
        <Outcome onStartOver={startOver} />
      ) : (
        <Suggestions onChoose={choose} onAgain={again} problem={problem} onStartOver={startOver} />
      )}
    </main>
  );
}
