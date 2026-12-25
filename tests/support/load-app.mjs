// Lets plain Node load the app's TypeScript, which leaves off file extensions
// and writes "@/" for src/. Import this first, then `await import()` app files.
// Needs Node 22.18 or newer, the first to run TypeScript without a flag.
import { registerHooks } from 'node:module';

const src = new URL('../../src/', import.meta.url).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/server') return nextResolve('next/server.js', context);
    if (context.parentURL?.startsWith(src) && /^(@\/|\.)/.test(specifier)) {
      specifier = new URL(specifier.replace(/^@\//, src), context.parentURL).href;
      if (!/\.\w+$/.test(specifier)) specifier += '.ts';
    }
    const found = nextResolve(specifier, context);
    return found.url.startsWith(src) ? { ...found, format: 'module-typescript' } : found;
  },
});
