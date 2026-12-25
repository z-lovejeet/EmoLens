import { lettersOf, lookOf } from '@/stage/looks';

/** A sensation word, set the way it feels. */
export function Felt({ type, live = false, className }: { type: string; live?: boolean; className?: string }) {
  return (
    <span
      className={className ? `felt ${className}` : 'felt'}
      style={lettersOf(type)}
      data-move={lookOf(type).letters.move}
      data-live={live}
    >
      {type}
    </span>
  );
}
