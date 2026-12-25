import type { Metadata } from 'next';
import { Results } from '@/components/results/Results';

export const metadata: Metadata = { title: 'Your words', robots: { index: false } };

export default function ResultsPage() {
  return <Results />;
}
