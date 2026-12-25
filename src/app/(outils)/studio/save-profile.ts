import type { BillingProfile } from '@/lib/studio-profile';

/**
 * Saves a few fields of the billing profile, then reads everything again. Gives what went wrong, or an empty text.
 * `base` is the token of the profile as last read: when Drive holds a newer one, nothing is written and that one is read.
 */
export async function saveProfileFields(profile: BillingProfile, base: string, changes: BillingProfile, reload: () => Promise<void>): Promise<string> {
  try {
    const response = await fetch('/api/studio/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...profile, ...changes, base }) });
    const result = await response.json();
    if (!response.ok && response.status !== 409) return result.error || 'Enregistrement impossible.';
    await reload();
    return response.ok ? '' : 'Tes réglages avaient changé entre-temps : ils viennent d’être relus. Recommence.';
  } catch { return 'La connexion a été coupée. Réessaie.'; }
}
