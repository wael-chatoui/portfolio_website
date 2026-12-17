import type { Metadata } from 'next';
import { devAuthEnabled } from '@/lib/studio';
import { getOwner } from '@/lib/studio-auth';
import Studio from './studio';
import './studio.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Studio | Wael Chatoui', robots: { index: false, follow: false } };
const loginErrors = ['refuse', 'jeton', 'drive', 'echec', 'config'] as const;

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ erreur?: string | string[] }> }) {
  const authenticated = (await getOwner()) !== null;
  const { erreur } = await searchParams;
  const loginError = loginErrors.find(item => item === erreur);
  return <Studio initiallyAuthenticated={authenticated} devLogin={devAuthEnabled()} loginError={authenticated ? undefined : loginError} />;
}
