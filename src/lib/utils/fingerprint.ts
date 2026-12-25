import type { RingLayer } from '@/stage/rings2d';

/** Every sensation in a check-in, strongest first, as one ring drawing. */
export function fingerprint(marks: { sensations: { type: string; intensity: number }[] }[]): RingLayer[] {
  return marks
    .flatMap((m) => m.sensations)
    .sort((a, b) => b.intensity - a.intensity)
    .filter((s, i, all) => all.findIndex((o) => o.type === s.type) === i)
    .slice(0, 4)
    .map(({ type, intensity }) => ({ type, intensity }));
}

/** The dictionary keeps zones, sensation names and an average strength. */
export function fingerprintOf(patterns: { sensations: string[]; avgIntensity: number }[]): RingLayer[] {
  return fingerprint(
    patterns.map((p) => ({
      sensations: p.sensations.map((type) => ({ type, intensity: Math.min(5, Math.max(1, Math.round(p.avgIntensity))) })),
    })),
  );
}

const SPARE = ['Aching', 'Fluttery', 'Heavy', 'Hollow', 'Churning', 'Buzzing', 'Cold', 'Hot'];

/** Cards made without a body map still get a pattern, always the same one for the same word. */
export function fingerprintFrom(word: string, level: string): RingLayer[] {
  let seed = 0;
  for (const c of word.toLowerCase()) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  const intensity = level === 'strong' ? 5 : level === 'mild' ? 2 : 4;
  return [
    { type: SPARE[seed % SPARE.length], intensity },
    { type: SPARE[(seed * 7 + 3) % SPARE.length], intensity: 2 },
  ];
}
