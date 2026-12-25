import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CardView } from '@/components/card/CardView';

export const metadata: Metadata = { title: 'A card', robots: { index: false } };

export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <CardView id={id} />
    </Suspense>
  );
}
