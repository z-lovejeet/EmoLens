'use client';

import { create } from 'zustand';
import { useComfort, type Comfort as Settings } from '@/lib/store/comfortStore';
import { Sheet } from '@/components/ui/Sheet';
import styles from './Comfort.module.css';

export const useComfortSheet = create<{ open: boolean; show: () => void; hide: () => void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));

type Key = keyof Settings;
interface Group<K extends Key = Key> {
  key: K;
  title: string;
  hint?: string;
  options: { value: Settings[K]; label: string }[];
}

const GROUPS: Group[] = [
  { key: 'light', title: 'Room light', options: [{ value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }] },
  {
    key: 'motion',
    title: 'Movement',
    hint: 'Still stops everything that moves by itself, including the figure.',
    options: [{ value: 'full', label: 'Moving' }, { value: 'still', label: 'Still' }],
  },
  {
    key: 'text',
    title: 'Text size',
    options: [{ value: 'default', label: 'Standard' }, { value: 'large', label: 'Large' }, { value: 'x-large', label: 'Largest' }],
  },
  {
    key: 'letters',
    title: 'Letter spacing',
    options: [{ value: 'normal', label: 'Standard' }, { value: 'airy', label: 'Roomy' }],
  },
  { key: 'contrast', title: 'Contrast', options: [{ value: 'normal', label: 'Standard' }, { value: 'more', label: 'More' }] },
];

/** Light, movement and text, the way you turn things down in a quiet room. */
export function Comfort() {
  const { open, hide } = useComfortSheet();
  const settings = useComfort();

  return (
    <Sheet open={open} onClose={hide} title="Comfort">
      <div className={styles.groups}>
        {GROUPS.map(({ key, title, hint, options }) => (
          <fieldset key={key} className={styles.group} data-key={key}>
            <legend className={styles.legend}>{title}</legend>
            <div className={styles.options}>
              {options.map(({ value, label }) => (
                <label key={value} className={styles.option} data-value={value}>
                  <input
                    type="radio"
                    name={`comfort-${key}`}
                    value={value}
                    checked={settings[key] === value}
                    onChange={() => settings.set(key, value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            {hint && <p className={styles.hint}>{hint}</p>}
          </fieldset>
        ))}
      </div>
    </Sheet>
  );
}
