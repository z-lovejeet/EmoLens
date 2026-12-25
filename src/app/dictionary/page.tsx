import type { Metadata } from 'next';
import { Words } from '@/components/words/Words';

export const metadata: Metadata = {
  title: 'My words',
  description: 'The words you’ve saved, what each one is like in your body, and what helped.',
};

export default function DictionaryPage() {
  return <Words />;
}
