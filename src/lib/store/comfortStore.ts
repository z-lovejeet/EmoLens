import { create } from 'zustand';

/**
 * Comfort settings: light, movement, text. They live on <html> as data
 * attributes, so CSS, the 3D stage and components all follow the same switch.
 */
export interface Comfort {
  light: 'day' | 'night';
  motion: 'full' | 'still';
  text: 'default' | 'large' | 'x-large';
  contrast: 'normal' | 'more';
  letters: 'normal' | 'airy';
}

export const COMFORT_KEY = 'emolens-comfort';

/**
 * Runs in <head> before anything paints, so saved settings never flash.
 * With nothing saved it follows the device, and it carries over settings from
 * the previous version's "emolens-a11y" key.
 */
export const COMFORT_SCRIPT = `(function(){try{
var d=document.documentElement,m=function(q){return matchMedia(q).matches},s=JSON.parse(localStorage.getItem('${COMFORT_KEY}')||'null')||{},o={};
if(!s.motion){try{o=(JSON.parse(localStorage.getItem('emolens-a11y')||'null')||{}).state||{}}catch(e){}}
d.dataset.light=s.light||(m('(prefers-color-scheme: dark)')?'night':'day');
d.dataset.motion=s.motion||(o.reducedMotion||m('(prefers-reduced-motion: reduce)')?'still':'full');
d.dataset.text=s.text||o.fontSize||'default';
d.dataset.contrast=s.contrast||(o.highContrast||m('(prefers-contrast: more)')?'more':'normal');
d.dataset.letters=s.letters||'normal';
}catch(e){}})()`;

interface ComfortState extends Comfort {
  set: <K extends keyof Comfort>(key: K, value: Comfort[K]) => void;
  /** Reads what the head script decided. Call once, on the client. */
  hydrate: () => void;
}

const DEFAULTS: Comfort = { light: 'day', motion: 'full', text: 'default', contrast: 'normal', letters: 'normal' };

export const useComfort = create<ComfortState>((set, get) => ({
  ...DEFAULTS,
  hydrate: () => {
    const { dataset } = document.documentElement;
    const found = Object.fromEntries(
      Object.keys(DEFAULTS).flatMap((key) => (dataset[key] ? [[key, dataset[key]]] : [])),
    );
    set(found as Partial<Comfort>);
  },
  set: (key, value) => {
    set({ [key]: value } as Partial<Comfort>);
    document.documentElement.dataset[key] = value;
    try {
      const { light, motion, text, contrast, letters } = get();
      localStorage.setItem(COMFORT_KEY, JSON.stringify({ light, motion, text, contrast, letters }));
    } catch {
      // Private browsing: settings last for this visit.
    }
  },
}));

export const useStill = () => useComfort((s) => s.motion === 'still');
