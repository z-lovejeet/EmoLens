'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RingArt } from '@/components/ui/RingArt';
import { Mark } from './Mark';
import styles from './Footer.module.css';

export function Footer() {
  const path = usePathname();
  if (path.startsWith('/checkin') || path.startsWith('/card')) return null;

  return (
    <footer className={styles.footer}>
      <RingArt className={styles.art} layers={[{ type: 'Hollow', intensity: 9 }]} live fill={0.98} seed={4} />
      <section className={styles.help} aria-labelledby="help-now">
        <h2 id="help-now" className={styles.title}>If you need someone right now</h2>
        <div className={styles.lines}>
          <a href="tel:988">Call or text 988</a>
          <a href="sms:741741&body=HOME">Text HOME to 741741</a>
        </div>
        <p className={styles.note}>
          Free, private, day and night, in the US. Anywhere else,{' '}
          <a className="link" href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">
            find a helpline in your country
          </a>
          .
        </p>
      </section>

      <div className={styles.base}>
        <p className={styles.about}>
          <Mark className={styles.mark} />
          <span>
            EmoLens suggests words for feelings. It doesn&rsquo;t diagnose anything, and it doesn&rsquo;t replace a doctor, a
            therapist or someone you trust.
          </span>
        </p>
        <ul className={styles.links}>
          <li><Link href="/checkin">Check in</Link></li>
          <li><Link href="/dictionary">My words</Link></li>
          <li>
            <a href="https://en.wikipedia.org/wiki/Alexithymia" target="_blank" rel="noopener noreferrer">What alexithymia is</a>
          </li>
          <li>
            <a href="https://988lifeline.org" target="_blank" rel="noopener noreferrer">988 Lifeline</a>
          </li>
          <li>
            <a href="https://www.crisistextline.org" target="_blank" rel="noopener noreferrer">Crisis Text Line</a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
