import { HUES, lookOf, type RingLook } from './looks';

/** The same ring patterns the body wears, drawn flat: cards, dictionary, loading. */
export interface RingLayer {
  type: string;
  intensity: number;
}

interface Options {
  x: number;
  y: number;
  /** Distance from the centre to the outermost ring. */
  reach: number;
  time?: number;
  seed?: number;
  /** Overrides every colour, for one-ink printing. */
  ink?: string;
}

const TAU = Math.PI * 2;

const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ramp = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function noise(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = ramp(0, 1, x - i), v = ramp(0, 1, y - j), w = ramp(0, 1, z - k);
  const at = (a: number, b: number, c: number) => hash(i + a, j + b, k + c);
  return mix(
    mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v),
    mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v),
    w,
  );
}
const thump = (t: number) => {
  const p = t - Math.floor(t);
  return ramp(0, 0.16, p) * (1 - ramp(0.16, 0.8, p));
};

export function drawRings(ctx: CanvasRenderingContext2D, layers: RingLayer[], options: Options) {
  const { x, y, reach, time = 0, seed = 1, ink } = options;
  const total = layers.reduce((sum, l) => sum + l.intensity, 0);
  if (!total) return;
  const step = reach / Math.max(total, 3);
  // Drooping rings hang below their centre, so lift them to sit in the middle.
  const droop = Math.max(...layers.map((l) => lookOf(l.type).ring.sag ?? 0));
  ctx.save();
  ctx.translate(x, y - reach * droop * 0.72);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  let from = 0;
  layers.forEach((layer, index) => {
    const look = lookOf(layer.type).ring;
    const color = ink ?? HUES[look.hue];
    drawLayer(ctx, look, { from, count: layer.intensity, step, time, color, seed: seed + index * 7.3 });
    if (index === 0) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(step * 0.17, 1.2), 0, TAU);
      ctx.fill();
    }
    from += layer.intensity;
  });
  ctx.restore();
}

function drawLayer(
  ctx: CanvasRenderingContext2D,
  look: RingLook,
  o: { from: number; count: number; step: number; time: number; color: string; seed: number },
) {
  const { from, count, step, time, color, seed } = o;
  const [amount, detail, speed] = look.wobble ?? [0, 1, 0];
  const [rate, push] = look.beat ?? [0, 0];
  const [dashes, share, turn] = look.dash ?? [0, 1, 0];
  const squash = look.squash ?? 0;
  const sag = look.sag ?? 0;
  const swell = 1 + thump(time * rate) * push;
  const fine = detail * 0.026;
  const jitter = (look.shake ?? 0) * step;
  const jx = jitter * Math.sin(time * 23 + seed), jy = jitter * Math.cos(time * 19 + seed);

  const place = (u: number, angle: number): [number, number] => {
    const c = Math.cos(angle), s = Math.sin(angle);
    const wander = (noise(c * u * fine + seed, s * u * fine + seed * 1.7, time * speed + seed) * 2 - 1) * amount;
    const r = Math.max(0, u + wander * ramp(0, 1.4, u)) * swell * step;
    return [(c * r) / (1 - squash * 0.36) + jx, (s * r) / (1 + squash * 0.42) + sag * r + jy];
  };

  if (look.fill) {
    ctx.globalAlpha = look.fill * 0.8;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) ctx.lineTo(...place(from + count, (i / 90) * TAU));
    if (from > 0) for (let i = 90; i >= 0; i--) ctx.lineTo(...place(from, (i / 90) * TAU));
    ctx.fill();
  }

  const stroke = (alpha: number, middle: number) => {
    const width = Math.max(look.weight * step, 0.9);
    ctx.strokeStyle = color;
    if (dashes > 0) {
      const around = middle * step * TAU;
      ctx.setLineDash([(around / dashes) * share, (around / dashes) * (1 - share)]);
      ctx.lineDashOffset = -turn * time * (around / dashes);
    } else ctx.setLineDash([]);
    const passes = look.soft ? 4 : 1;
    for (let p = 0; p < passes; p++) {
      const spread = passes === 1 ? 0 : (p / (passes - 1)) * look.soft! * step * 0.7;
      ctx.globalAlpha = passes === 1 ? alpha : (alpha / passes) * 1.25;
      ctx.lineWidth = Math.max(width - spread * 0.4 + spread * 1.1, 0.8);
      ctx.stroke();
    }
  };

  if (look.swirl) {
    const arms = look.swirl;
    const end = (TAU * count) / arms;
    const steps = Math.ceil(end * 16);
    for (let a = 0; a < arms; a++) {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * end;
        const u = from + 0.12 + (angle / TAU) * arms * 0.96;
        ctx.lineTo(...place(u, angle + (a / arms) * TAU + turn * time));
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 1;
      ctx.lineWidth = Math.max(look.weight * step, 0.9);
      ctx.stroke();
    }
    return;
  }

  const flow = look.flow ?? 0;
  for (let k = 0; k < count; k++) {
    const travelled = (((k + 0.5 + flow * time) % count) + count) % count;
    const u = from + travelled;
    // Travelling rings fade in at one edge and out at the other.
    const alpha = flow ? ramp(0, 0.45, travelled) * ramp(0, 0.45, count - travelled) : 1;
    ctx.beginPath();
    const steps = amount ? 128 : 72;
    for (let i = 0; i <= steps; i++) ctx.lineTo(...place(u, (i / steps) * TAU));
    ctx.closePath();
    stroke(alpha, u);
  }
}
