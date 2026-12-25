'use client';

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { useStill } from '@/lib/store/comfortStore';
import styles from './Lanyard.module.css';

/** Hangs a card from a strap. It swings when the page moves or someone pulls it. */
export function Lanyard({ children }: { children: ReactNode }) {
  const hang = useRef<HTMLDivElement>(null);
  const still = useStill();
  const body = useRef({ angle: 0, speed: 0, held: null as null | { offset: number } });

  useEffect(() => {
    const el = hang.current;
    if (!el || still) return;
    const b = body.current;
    let frame = 0, last = 0, scrolled = window.scrollY, seen = false;
    b.angle = 0.05;
    const swing = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.032);
      last = now;
      const y = window.scrollY;
      b.speed += Math.max(-60, Math.min(60, y - scrolled)) * 0.0022;
      scrolled = y;
      if (!b.held) {
        b.speed += (-b.angle * 9.5 - b.speed * 0.75 + Math.sin(now / 1900) * 0.035) * dt;
        b.angle += b.speed * dt;
      }
      el.style.rotate = `${b.angle}rad`;
      if (seen) frame = requestAnimationFrame(swing);
    };
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      cancelAnimationFrame(frame);
      last = 0;
      scrolled = window.scrollY;
      if (seen) frame = requestAnimationFrame(swing);
    });
    sight.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      sight.disconnect();
      el.style.rotate = '';
    };
  }, [still]);

  const angleTo = (e: PointerEvent) => {
    const el = hang.current!;
    const box = el.parentElement!.getBoundingClientRect();
    const pivot = parseFloat(getComputedStyle(el).getPropertyValue('--strap')) || 200;
    return -Math.atan2(e.clientX - (box.left + box.width / 2), e.clientY - box.top + pivot);
  };

  return (
    <div className={styles.space}>
      <div
        ref={hang}
        className={styles.hang}
        onPointerDown={(e) => {
          if (still || e.pointerType === 'touch') return;
          e.currentTarget.setPointerCapture(e.pointerId);
          body.current.held = { offset: body.current.angle - angleTo(e) };
        }}
        onPointerMove={(e) => {
          const b = body.current;
          if (!b.held) return;
          const next = Math.max(-0.5, Math.min(0.5, angleTo(e) + b.held.offset));
          b.speed = (next - b.angle) * 22;
          b.angle = next;
        }}
        onPointerUp={() => (body.current.held = null)}
        onPointerCancel={() => (body.current.held = null)}
      >
        <div className={styles.strap} aria-hidden="true">
          <span />
        </div>
        {children}
      </div>
    </div>
  );
}
