import type { Metadata, Viewport } from 'next';
import { Anybody, Atkinson_Hyperlegible_Next } from 'next/font/google';
import { ViewTransition } from 'react';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { Toast } from '@/components/ui/Toast';
import { COMFORT_SCRIPT } from '@/lib/store/comfortStore';
import { StageCanvas } from '@/stage/StageCanvas';
import './globals.css';

/** Goes from half as wide to half as wide again, so words can be set the way they feel. */
const display = Anybody({ subsets: ['latin'], axes: ['wdth'], display: 'swap', variable: '--font-display' });
/** Drawn by the Braille Institute so similar letters are hard to mix up. */
const text = Atkinson_Hyperlegible_Next({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-text',
  adjustFontFallback: false,
});

const description =
  'Some feelings are easier to point at than to name. Touch the body, say what it’s like, and get words that might fit.';

export const metadata: Metadata = {
  title: { default: 'EmoLens: where do you feel it?', template: '%s | EmoLens' },
  description,
  keywords: ['alexithymia', 'autism', 'neurodivergent', 'interoception', 'body sensations', 'emotions', 'communication cards'],
  openGraph: { title: 'EmoLens: where do you feel it?', description, type: 'website' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#cfd8bd' },
    { media: '(prefers-color-scheme: dark)', color: '#10163f' },
  ],
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: COMFORT_SCRIPT }} />
      </head>
      <body>
        <AuthProvider>
          <Header />
          <StageCanvas />
          {/* The page changes; the figure on the stage stays where it is and moves to its next pose. */}
          <ViewTransition default="page">{children}</ViewTransition>
          <Footer />
          <Toast />
        </AuthProvider>
      </body>
    </html>
  );
}
