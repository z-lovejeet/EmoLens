'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { saveCardLocal } from '@/lib/db/local/cardOperations';
import { useToastStore } from '@/lib/store/toastStore';
import { cardImage, cardText } from '@/lib/utils/cardImage';
import styles from './CardActions.module.css';
import { ShowCard, type CardFace } from './ShowCard';

const fileName = (emotion: string) => `emolens-${emotion.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'card'}.png`;

export function CardActions({ face, id }: { face: CardFace; id?: string }) {
  const toast = useToastStore((s) => s.show);
  const [held, setHeld] = useState(false);
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!held) return;
    dialog.current?.showModal();
    // Keep the phone awake while someone is reading it.
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock?.request('screen').then((l) => (lock = l), () => {});
    return () => void lock?.release();
  }, [held]);

  const save = async () => {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await cardImage(face));
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName(face.emotion);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('Card saved as a picture', 'success');
      await saveCardLocal({
        id: id ?? crypto.randomUUID(),
        checkin_id: null,
        emotion: face.emotion,
        intensity_level: face.level,
        what_helps_me: face.helps,
        validation_message: face.note ?? null,
        created_at: new Date().toISOString(),
        synced: false,
        synced_at: null,
      }).catch((error) => console.error('[card]', error));
    } catch (error) {
      console.error('[card]', error);
      toast('The picture couldn’t be made. You can still hold up the card or take a screenshot.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    setBusy(true);
    try {
      const file = new File([await cardImage(face)], fileName(face.emotion), { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else if (navigator.share) await navigator.share({ text: cardText(face) });
      else {
        await navigator.clipboard.writeText(cardText(face));
        toast('Card copied as text. Paste it into a message.', 'success');
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('[card]', error);
        toast('Sharing didn’t work here. Save the picture and send that instead.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className={styles.actions}>
        <Button onClick={() => setHeld(true)}>Hold it up</Button>
        <Button variant="quiet" onClick={save} disabled={busy}>Save picture</Button>
        <Button variant="quiet" onClick={share} disabled={busy}>Send</Button>
      </div>
      {held && (
        <dialog ref={dialog} className={styles.held} aria-label="Card, full screen" onClose={() => setHeld(false)}>
          <ShowCard face={face} size="hold" as="h2" />
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>Close</button>
        </dialog>
      )}
    </>
  );
}
