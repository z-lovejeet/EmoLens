/** Small, drawn for this app. 24px grid, 2.2px line. */
import type { ReactNode } from 'react';

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const HomeIcon = () => (
  <Icon>
    <path d="M4 11.2 12 4l8 7.2V20h-5.4v-5.2H9.4V20H4z" />
  </Icon>
);
/** A touch and the rings it makes. */
export const TouchIcon = () => (
  <Icon>
    <circle cx="10" cy="10.4" r="1.4" fill="currentColor" stroke="none" />
    <path d="M10.4 5.6a4.9 4.9 0 1 0 4.4 5.2 4.7 4.7 0 0 0-4.4-5.2z" />
    <path d="M12.2 2.4a9.4 9.4 0 1 0 9 9.8 9.3 9.3 0 0 0-9-9.8z" />
  </Icon>
);
/** Words of different weights. */
export const WordsIcon = () => (
  <Icon>
    <path d="M4 6.5h10" strokeWidth="4" />
    <path d="M4 12.5h16" strokeWidth="1.5" />
    <path d="M4 18h7" strokeWidth="3" />
    <path d="M15.5 18H20" strokeWidth="2" />
  </Icon>
);
/** Half lit: light, movement and text. */
export const ComfortIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M12 3.4a8.6 8.6 0 0 1 0 17.2z" fill="currentColor" stroke="none" />
  </Icon>
);
