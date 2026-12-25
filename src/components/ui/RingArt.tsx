'use client';

import { useEffect, useRef } from 'react';
import { drawRings, type RingLayer } from '@/stage/rings2d';
import { useStill } from '@/lib/store/comfortStore';

interface Props {
  layers: RingLayer[];
  /** Keeps moving while it is on screen. */
  live?: boolean;
  /** How much of the half-width the rings use. */
  fill?: number;
  /** Where the centre sits, as shares of the box. */
  centre?: [x: number, y: number];
  seed?: number;
  /** A CSS variable name to print every ring in, e.g. "--ink". */
  ink?: string;
  className?: string;
}

/** Ring artwork for a set of sensations. Decorative: always describe it in text nearby. */
export function RingArt({ layers, live = false, fill = 0.9, centre = [0.5, 0.5], seed = 1, ink, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useStill();
  const spec = JSON.stringify({ layers, fill, centre, seed, ink });
  const moving = live && !still;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const o = JSON.parse(spec) as Required<Pick<Props, 'layers' | 'fill' | 'centre' | 'seed'>> & { ink?: string };
    let frame = 0;
    let visible = false;
    const began = performance.now();

    const paint = (now: number) => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      drawRings(ctx, o.layers, {
        x: w * o.centre[0],
        y: h * o.centre[1],
        reach: (Math.min(w, h) / 2) * o.fill,
        time: moving ? 1.35 + (now - began) / 1000 : 1.35,
        seed: o.seed,
        ink: o.ink ? getComputedStyle(canvas).getPropertyValue(o.ink) : undefined,
      });
    };
    const loop = (now: number) => {
      paint(now);
      if (moving && visible) frame = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(loop);
    };

    const size = new ResizeObserver(start);
    size.observe(canvas);
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    sight.observe(canvas);
    // One-ink art follows the room light.
    const light = o.ink ? new MutationObserver(() => setTimeout(start, 720)) : null;
    light?.observe(document.documentElement, { attributeFilter: ['data-light', 'data-contrast'] });
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      light?.disconnect();
    };
  }, [spec, moving]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
