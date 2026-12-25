'use client';

import Link from 'next/link';
import type { ComponentProps, PointerEvent } from 'react';

type Variant = 'fill' | 'quiet' | 'plain';

/** Rings on a button open from wherever the pointer came in. */
function follow(e: PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--px', `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty('--py', `${e.clientY - box.top}px`);
}

const names = (variant: Variant, small?: boolean, className?: string) =>
  ['button', variant !== 'fill' && variant, small && 'small', className].filter(Boolean).join(' ');

interface Look {
  variant?: Variant;
  small?: boolean;
}

export function Button({ variant = 'fill', small, className, type = 'button', ...rest }: ComponentProps<'button'> & Look) {
  return <button type={type} className={names(variant, small, className)} onPointerEnter={follow} {...rest} />;
}

export function ButtonLink({ variant = 'fill', small, className, ...rest }: ComponentProps<typeof Link> & Look) {
  return <Link className={names(variant, small, className)} onPointerEnter={follow} {...rest} />;
}
