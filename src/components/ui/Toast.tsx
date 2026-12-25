'use client';

import { useEffect } from 'react';
import { useToastStore } from '@/lib/store/toastStore';
import styles from './Toast.module.css';

/** Short confirmations. Problems stay longer than good news. */
export function Toast() {
  const { id, message, type, visible, dismiss } = useToastStore();

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(dismiss, type === 'error' ? 7000 : 3600);
    return () => clearTimeout(timer);
  }, [visible, id, type, dismiss]);

  return (
    <div className={styles.region} role="status" aria-live="polite">
      {visible && (
        <p key={id} className={styles.toast} data-type={type}>
          {message}
        </p>
      )}
    </div>
  );
}
