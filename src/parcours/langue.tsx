'use client';

import { useState } from 'react';
import { setUserLocale } from '@/i18n/locale';

type Props = {
  locale: 'fr' | 'en';
  /** Accessible name of the group, from messages (e.g. "Langue"). */
  label: string;
  /** Accessible names of the two buttons, from messages (e.g. "Français", "English"). */
  names: { fr: string; en: string };
};

/** FR / EN switch for the top bar (class "barre"). Sets the NEXT_LOCALE cookie, then reloads the document. */
export default function Langue({ locale, label, names }: Props) {
  const [attente, setAttente] = useState(false);

  async function choisir(next: 'fr' | 'en') {
    if (next === locale || attente) return;
    setAttente(true);
    try {
      await setUserLocale(next);
    } finally {
      location.reload();
    }
  }

  return (
    <div className="barre-langue" role="group" aria-label={label} data-attente={attente || undefined}>
      {(['fr', 'en'] as const).map((l, i) => (
        <span key={l} className="barre-langue-i">
          {i > 0 && <span className="barre-langue-sep" aria-hidden="true">/</span>}
          <button
            type="button"
            lang={l}
            className="barre-langue-b"
            aria-pressed={l === locale}
            aria-label={names[l]}
            onClick={() => choisir(l)}
          >
            {l.toUpperCase()}
          </button>
        </span>
      ))}
    </div>
  );
}
