import type { Metadata } from 'next';
import { Checkin } from '@/components/checkin/Checkin';

export const metadata: Metadata = {
  title: 'Check in',
  description: 'Touch where you feel something, say what it’s like, and get words that might fit.',
};

export default function CheckinPage() {
  return <Checkin />;
}
