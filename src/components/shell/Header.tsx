'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useComfort } from '@/lib/store/comfortStore';
import { Account } from './Account';
import { Comfort, useComfortSheet } from './Comfort';
import { ComfortIcon, HomeIcon, TouchIcon, WordsIcon } from './icons';
import { Mark } from './Mark';
import styles from './Header.module.css';

const PLACES = [
  { href: '/checkin', label: 'Check in', Icon: TouchIcon },
  { href: '/dictionary', label: 'My words', Icon: WordsIcon },
];

/** A ring drawn round the page you are on. */
const HereRing = () => (
  <svg className={styles.ring} viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
    <path pathLength={1} d="M52 3.4C76 2.2 97.6 7.6 97.4 19.4 97.2 31.8 74 37 49.6 36.8 24 36.6 2.8 31.6 2.6 20.2 2.4 8.4 25 3 58 3.8" />
  </svg>
);

export function Header() {
  const path = usePathname();
  const showComfort = useComfortSheet((s) => s.show);
  const hydrate = useComfort((s) => s.hydrate);
  const [away, setAway] = useState<'top' | 'hidden' | 'back'>('top');
  // These pages are one task each, so the bottom bar stays out of the way.
  const focused = path.startsWith('/checkin') || path.startsWith('/results') || path.startsWith('/card');

  useEffect(() => {
    hydrate();
    // Colour changes ease only after the first paint.
    const frame = requestAnimationFrame(() => document.documentElement.setAttribute('data-ready', ''));
    return () => cancelAnimationFrame(frame);
  }, [hydrate]);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 90) setAway('top');
      else if (y > last + 4) setAway('hidden');
      else if (y < last - 4) setAway('back');
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <a href="#main" className={styles.skip}>Skip to content</a>
      <header className={styles.header} data-at={away} data-focused={focused}>
        <Link href="/" className={styles.brand} aria-label="EmoLens home">
          <Mark className={styles.mark} />
          <span>EmoLens</span>
        </Link>
        <nav className={styles.nav} aria-label="Main">
          {PLACES.map(({ href, label }) => {
            const here = path.startsWith(href);
            return (
              <Link key={href} href={href} className={styles.place} aria-current={here ? 'page' : undefined}>
                {label}
                <HereRing />
              </Link>
            );
          })}
        </nav>
        <button type="button" className={styles.comfort} onClick={showComfort}>
          <ComfortIcon />
          <span>Comfort</span>
        </button>
        <Account />
      </header>

      <nav className={styles.bar} data-away={focused} aria-label="Main">
        <Link href="/" aria-current={path === '/' ? 'page' : undefined}>
          <HomeIcon />
          Home
        </Link>
        {PLACES.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}>
            <Icon />
            {label}
          </Link>
        ))}
        <button type="button" onClick={showComfort}>
          <ComfortIcon />
          Comfort
        </button>
      </nav>
      <Comfort />
    </>
  );
}
