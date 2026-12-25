'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CardActions } from '@/components/card/CardActions';
import { Lanyard } from '@/components/card/Lanyard';
import { ShowCard, type CardFace, type Level } from '@/components/card/ShowCard';
import { Button } from '@/components/ui/Button';
import { rateStrategyLocal, saveCopingLocal } from '@/lib/db/local/operations';
import { saveDictionaryAndCardDual } from '@/lib/db/supabase/sync';
import { useCheckinStore } from '@/lib/store/checkinStore';
import { useDictionaryStore } from '@/lib/store/dictionaryStore';
import { useToastStore } from '@/lib/store/toastStore';
import { fingerprint } from '@/lib/utils/fingerprint';
import styles from './Outcome.module.css';
import { Strategy } from './Strategy';

export function Outcome({ onStartOver }: { onStartOver: () => void }) {
  const store = useCheckinStore();
  const { selectedEmotion, copingStrategies, communicationCard, marks, threadId, feedback, saved } = store;
  const toast = useToastStore((s) => s.show);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(0);
  const word = selectedEmotion ?? '';

  const face: CardFace = {
    emotion: communicationCard?.emotion || word,
    level: (communicationCard?.intensityLevel ?? 'moderate') as Level,
    helps: communicationCard?.whatHelpsMe ?? copingStrategies.map((s) => s.name),
    note: communicationCard?.validationMessage,
    layers: fingerprint(marks),
  };

  const change = () => {
    store.clearChoice();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const rate = async (name: string, helped: boolean) => {
    store.setFeedback(name, helped);
    const category = copingStrategies.find((s) => s.name === name)?.category ?? 'cognitive';
    try {
      await saveCopingLocal({
        id: crypto.randomUUID(),
        checkin_id: threadId,
        strategy_name: name,
        category,
        was_helpful: helped,
        created_at: new Date().toISOString(),
      });
      // Already in the dictionary? Then it learns straight away. If not, saving the word carries this along.
      await rateStrategyLocal(word, name, helped);
    } catch (error) {
      console.error('[feedback]', error);
    }
  };

  const save = async () => {
    setSaving(true);
    const now = new Date().toISOString();
    const rated = (helped: boolean) => Object.keys(feedback).filter((name) => feedback[name] === helped);
    try {
      await saveDictionaryAndCardDual(
        {
          id: crypto.randomUUID(),
          emotion: word,
          body_patterns: marks.map(({ zone, sensations }) => ({
            zone,
            sensations: sensations.map((s) => s.type),
            avgIntensity: Math.round(sensations.reduce((sum, s) => sum + s.intensity, 0) / sensations.length),
          })),
          frequency: 1,
          effective_coping: rated(true),
          ineffective_coping: rated(false),
          first_identified: now,
          last_identified: now,
          synced: false,
          synced_at: null,
          updated_at: now,
        },
        {
          id: communicationCard?.id ?? crypto.randomUUID(),
          checkin_id: threadId,
          emotion: face.emotion,
          intensity_level: face.level,
          what_helps_me: face.helps,
          validation_message: face.note ?? null,
          created_at: now,
          synced: false,
          synced_at: null,
        },
      );
      await useDictionaryStore.getState().refresh();
      store.setSaved();
      toast(`Saved ${word} to My words`, 'success');
    } catch (error) {
      console.error('[save]', error);
      toast('That didn’t save. This browser may be blocking storage, for example in a private window.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className={styles.chosen}>
        <p>You chose</p>
        <h1 className={styles.word} style={{ '--n': Math.max(word.length, 6) } as React.CSSProperties}>{word}</h1>
        <p className={styles.lead}>
          It&rsquo;s one word for right now.{' '}
          {store.suggestions.length > 0 && (
            <button type="button" className="link" onClick={change}>Choose a different one</button>
          )}
        </p>
      </section>

      <section className={styles.help} aria-labelledby="help-title">
        <h2 id="help-title" className={styles.heading}>Things that might help</h2>
        <ul>
          {copingStrategies.map((strategy, i) => (
            <Strategy
              key={strategy.name}
              strategy={strategy}
              open={open === i}
              onToggle={() => setOpen(open === i ? -1 : i)}
              helped={feedback[strategy.name]}
              onRate={(helped) => void rate(strategy.name, helped)}
            />
          ))}
        </ul>
      </section>

      <section className={styles.show} aria-labelledby="card-title">
        <div className={styles.hang}>
          <Lanyard>
            <ShowCard face={face} />
          </Lanyard>
        </div>
        <div>
          <h2 id="card-title" className={styles.heading}>A card to show someone</h2>
          <p className={styles.lead}>For when talking is too much. Hold it up, save it as a picture or send it.</p>
          <CardActions face={face} id={communicationCard?.id} />
        </div>
      </section>

      <section className={styles.keep} aria-labelledby="keep-title">
        <h2 id="keep-title" className={styles.heading}>{saved ? 'Saved to My words' : 'Keep this word?'}</h2>
        <p className={styles.lead}>
          {saved
            ? 'Next time something feels like this, you’ll have a word for it, and a note of what helped.'
            : 'Save it with your map, so next time you can see what it was like and what helped.'}
        </p>
        <div className={styles.actions}>
          {saved ? (
            <Link href="/dictionary" className="button">See My words</Link>
          ) : (
            <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save to My words'}</Button>
          )}
          <Button variant="quiet" onClick={onStartOver}>New check-in</Button>
        </div>
      </section>
    </>
  );
}
