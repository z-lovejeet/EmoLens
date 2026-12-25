'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { getCardLocal } from '@/lib/db/local/cardOperations';
import { getDictionaryEntryByEmotion } from '@/lib/db/local/operations';
import { fingerprintFrom, fingerprintOf } from '@/lib/utils/fingerprint';
import { StagePose } from '@/stage/StageCanvas';
import { CardActions } from './CardActions';
import styles from './CardView.module.css';
import { ShowCard, type CardFace, type Level } from './ShowCard';

const LEVEL_NAMES: Level[] = ['mild', 'moderate', 'strong'];
const short = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');

/** Cards can arrive inside a link, so nothing in one is trusted to be the right shape. */
function fromLink(data: string): Omit<CardFace, 'layers'> | null {
  try {
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(data), (c) => c.charCodeAt(0))));
    const emotion = short(raw.emotion, 60);
    if (!emotion) return null;
    return {
      emotion,
      level: LEVEL_NAMES.includes(raw.intensityLevel) ? raw.intensityLevel : 'moderate',
      helps: Array.isArray(raw.whatHelpsMe) ? raw.whatHelpsMe.map((h: unknown) => short(h, 200)).filter(Boolean).slice(0, 6) : [],
      note: short(raw.validationMessage, 300) || null,
    };
  } catch {
    return null;
  }
}

async function findCard(id: string, data: string | null): Promise<CardFace | null> {
  const linked = data ? fromLink(data) : null;
  const saved = linked ? null : await getCardLocal(id);
  const card = linked ?? (saved && {
    emotion: saved.emotion,
    level: saved.intensity_level,
    helps: saved.what_helps_me,
    note: saved.validation_message,
  });
  if (!card) return null;
  const word = await getDictionaryEntryByEmotion(card.emotion).catch(() => undefined);
  const layers = word?.body_patterns.length ? fingerprintOf(word.body_patterns) : fingerprintFrom(card.emotion, card.level);
  return { ...card, layers };
}

export function CardView({ id }: { id: string }) {
  const router = useRouter();
  const data = useSearchParams().get('data');
  const [face, setFace] = useState<CardFace | null | undefined>(undefined);

  useEffect(() => {
    let left = false;
    findCard(id, data)
      .catch((error) => {
        console.error('[card]', error);
        return null;
      })
      .then((found) => {
        if (!left) setFace(found);
      });
    return () => {
      left = true;
    };
  }, [id, data]);

  if (face === undefined) return <main id="main" className={styles.blank} aria-busy="true"><StagePose pose={{ show: false }} /></main>;
  if (face === null) {
    return (
      <main id="main" className={styles.missing}>
        <StagePose pose={{ show: false }} />
        <h1>This card isn&rsquo;t on this device</h1>
        <p>Cards are kept in the browser that made them. Open it there, or ask the person to send you the picture.</p>
        <ButtonLink href="/dictionary">Go to My words</ButtonLink>
      </main>
    );
  }
  return (
    <main id="main" className={styles.page}>
      <StagePose pose={{ show: false }} />
      <ShowCard face={face} size="hold" as="h1" />
      <div className={styles.bar}>
        <button type="button" className={styles.back} onClick={() => router.back()}>Back</button>
        <CardActions face={face} id={id} />
      </div>
    </main>
  );
}
