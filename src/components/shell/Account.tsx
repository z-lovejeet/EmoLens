'use client';

import { useId, useRef } from 'react';
import { useAuthStore } from '@/lib/store/authStore';
import styles from './Account.module.css';

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

/** Signing in is optional, so it says what it does before it does it. */
export function Account() {
  const { user, isLoading, isAuthenticated, signInWithGoogle, signOut } = useAuthStore();
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const name: string = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Account';
  const signedIn = isAuthenticated && !!user;

  return (
    <div className={styles.account}>
      <button type="button" className={styles.toggle} popoverTarget={id} aria-busy={isLoading}>
        {signedIn ? name.split(' ')[0] : 'Sign in'}
      </button>
      <div id={id} ref={menu} popover="auto" className={styles.menu}>
        {signedIn ? (
          <>
            <p className={styles.name}>{name}</p>
            {user.email && <p className={styles.email}>{user.email}</p>}
            <p className={styles.text}>Words you save are also copied to your account.</p>
            <button
              type="button"
              className="button quiet small"
              onClick={() => {
                menu.current?.hidePopover();
                void signOut();
              }}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <p className={styles.text}>
              You don&rsquo;t need an account. Signing in keeps a copy of the words you save, as well as the ones on this device.
            </p>
            <button type="button" className={styles.google} onClick={() => void signInWithGoogle()}>
              <GoogleMark />
              Sign in with Google
            </button>
          </>
        )}
      </div>
    </div>
  );
}
