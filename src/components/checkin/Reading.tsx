'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useStage } from '@/stage/stageStore';
import styles from './Reading.module.css';

interface Props {
  title: string;
  onStop: () => void;
}

const NOTES = [
  { after: 0, text: 'This can take up to half a minute. If you like, breathe with the figure while you wait.' },
  { after: 14, text: 'Still working on it. Nothing is stuck.' },
  { after: 30, text: 'This is slower than usual, but it’s still going. You can stop and try again any time.' },
];

/** The wait. The figure turns and a band of contour lines reads it from head to foot. */
export function Reading({ title, onStop }: Props) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const { setReading, setHover } = useStage.getState();
    setReading(true);
    setHover(null);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(timer);
      setReading(false);
    };
  }, []);

  const note = NOTES.findLast((n) => seconds >= n.after) ?? NOTES[0];
  return (
    <div className={styles.reading} role="status" aria-live="polite">
      <h1 className={styles.title}>{title}</h1>
      <p key={note.after} className={styles.note}>{note.text}</p>
      <Button variant="quiet" small onClick={onStop}>Stop</Button>
    </div>
  );
}
