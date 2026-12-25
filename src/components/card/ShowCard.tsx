import { RingArt } from '@/components/ui/RingArt';
import type { RingLayer } from '@/stage/rings2d';
import styles from './ShowCard.module.css';

export type Level = 'mild' | 'moderate' | 'strong';
export const LEVELS: Record<Level, string> = { mild: 'A little', moderate: 'Quite a lot', strong: 'Very strongly' };

export interface CardFace {
  emotion: string;
  level: Level;
  helps: string[];
  note?: string | null;
  layers: RingLayer[];
}

interface Props {
  face: CardFace;
  /** `hold` fills the screen so it can be read from across a table. */
  size?: 'card' | 'hold';
  live?: boolean;
  as?: 'h1' | 'h2' | 'h3';
}

/**
 * The card someone holds up instead of talking.
 * It is an object, not a panel: it keeps its own colours in any light.
 */
export function ShowCard({ face, size = 'card', live = true, as: Heading = 'h3' }: Props) {
  const { emotion, level, helps, note, layers } = face;
  return (
    <article className={styles.card} data-size={size} aria-label={`Card: I'm feeling ${emotion}`}>
      <div className={styles.front}>
        <RingArt className={styles.art} layers={layers} live={live} fill={size === 'hold' ? 0.8 : 0.84} centre={size === 'hold' ? [0.72, 0.3] : [0.74, 0.25]} />
        <p className={styles.lead}>I&rsquo;m feeling</p>
        <Heading className={styles.emotion} style={{ '--n': Math.max(emotion.length, 7) } as React.CSSProperties}>
          {emotion}
        </Heading>
        <p className={styles.level}>{LEVELS[level] ?? level}</p>
      </div>
      <div className={styles.back}>
        <h4 className={styles.helpTitle}>What helps me right now</h4>
        <ul className={styles.helps}>
          {helps.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {note && <p className={styles.note}>{note}</p>}
      </div>
    </article>
  );
}
